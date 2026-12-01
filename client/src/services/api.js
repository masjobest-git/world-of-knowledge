import { BUILDING_POLICY, getUpgradeRule } from '../utils/buildingUpgrades.js'
import { readRewardSummary } from '../utils/rewards.js'

function getCsrfToken() {
  const cookie = document.cookie
    .split('; ')
    .find((item) => item.startsWith('csrftoken='))

  return cookie ? decodeURIComponent(cookie.slice(10)) : null
}

async function request(endpoint, options = {}) {
  const response = await fetch(`/api${endpoint}`, {
    ...options,
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const error = new Error(
      data?.error || `Request failed (${response.status}).`,
    )

    error.status = response.status
    error.errors = data?.errors || {}

    throw error
  }

  return data
}

async function post(endpoint, data = {}) {
  await request('/auth/csrf/')

  const token = getCsrfToken()

  if (!token) {
    throw new Error('CSRF token is missing.')
  }

  return request(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': token,
    },
    body: JSON.stringify(data),
  })
}

export function getHealthStatus() {
  return request('/health/')
}

export function registerUser(data) {
  return post('/auth/register/', data)
}

export function loginUser(data) {
  return post('/auth/login/', data)
}

export function logoutUser() {
  return post('/auth/logout/')
}

export function getCurrentUser() {
  return request('/auth/me/')
}

export function getPlayerProfile() {
  return request('/player/profile/')
}

export function getLocations() {
  return request('/locations/')
}

export function getMissions(locationId) {
  return request(`/locations/${locationId}/missions/`)
}

export function getQuestions(missionId) {
  return request(`/missions/${missionId}/questions/`)
}

function readCompletedIds(data) {
  if (
    !Array.isArray(data?.completedIds) ||
    data.completedIds.some((id) => typeof id !== 'string') ||
    new Set(data.completedIds).size !== data.completedIds.length
  ) {
    throw new Error('Invalid activity progress.')
  }
  return data.completedIds
}

export async function getMarketProgress() {
  return readCompletedIds(await request('/market/progress/'))
}

export async function submitMarketAnswer(questId, answer) {
  if (
    typeof questId !== 'string' ||
    !Number.isSafeInteger(answer) ||
    answer < 0 ||
    answer > 100000
  ) {
    throw new Error('Invalid activity answer.')
  }
  const data = await post(
    `/market/quests/${encodeURIComponent(questId)}/complete/`,
    { answer },
  )
  const completedIds = readCompletedIds(data)
  if (
    typeof data.correct !== 'boolean' ||
    typeof data.newlyCompleted !== 'boolean' ||
    (data.correct && !completedIds.includes(questId)) ||
    (data.newlyCompleted && !data.correct)
  ) {
    throw new Error('Invalid activity result.')
  }
  return {
    correct: data.correct,
    newlyCompleted: data.newlyCompleted,
    completedIds,
  }
}

export async function getPlayerRewards() {
  return readRewardSummary(await request('/player/rewards/'))
}

export async function upgradeBuilding(building, targetLevel) {
  if (
    !BUILDING_POLICY.buildings.includes(building) ||
    !getUpgradeRule(targetLevel)
  ) {
    throw new Error('Invalid building upgrade.')
  }
  const summary = readRewardSummary(
    await post(`/city/buildings/${building}/upgrade/`, { targetLevel }),
  )
  if (summary.buildingLevels[building] < targetLevel)
    throw new Error('Invalid building level.')
  return summary
}
