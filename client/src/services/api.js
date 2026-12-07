import {
  isFamilyId,
  isFamilyCode,
  isFamilyPassword,
  readFamilyOverview,
  readFamilyCode,
} from '../utils/familyAccounts.js'
import {
  isChildId,
  readParentChildren,
  readParentReport,
} from '../utils/parentDashboard.js'
import { readDailyStatus, DAILY_BONUS } from '../utils/dailyChallenges.js'
import { isSpellingAnswer } from '../utils/spelling.js'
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

async function getActivityProgress(area) {
  return readCompletedIds(await request(`/${area}/progress/`))
}

export function getMarketProgress() {
  return getActivityProgress('market')
}

export function getLibraryProgress() {
  return getActivityProgress('library')
}

async function submitActivityAnswer(area, questId, answer) {
  const spelling = area === 'library' && /^alphabet-(?:[1-9]|10)$/.test(questId)
  const valid = spelling
    ? isSpellingAnswer(answer)
    : Number.isSafeInteger(answer) && answer >= 0 && answer <= 100000
  if (typeof questId !== 'string' || !valid) {
    throw new Error('Invalid activity answer.')
  }
  const data = await post(
    `/${area}/quests/${encodeURIComponent(questId)}/complete/`,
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

export function submitMarketAnswer(questId, answer) {
  return submitActivityAnswer('market', questId, answer)
}

export function submitLibraryAnswer(questId, answer) {
  const spelling = /^alphabet-(?:[1-9]|10)$/.test(questId)
  if (
    spelling
      ? !isSpellingAnswer(answer)
      : !Number.isInteger(answer) || answer < 0 || answer > 2
  ) {
    return Promise.reject(new Error('Invalid activity answer.'))
  }
  return submitActivityAnswer('library', questId, answer)
}

export function getGardenProgress() {
  return getActivityProgress('garden')
}

export function submitGardenAnswer(questId, answer) {
  if (
    typeof questId !== 'string' ||
    !/^garden-[a-z]+-(?:[1-9]|10)$/.test(questId) ||
    !Number.isInteger(answer) ||
    answer < 0 ||
    answer > 2
  ) {
    return Promise.reject(new Error('Invalid garden answer.'))
  }
  return submitActivityAnswer('garden', questId, answer)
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

export function getAvatarSelection() {
  return request('/player/avatar-selection/')
}

export function saveAvatarSelection(selection) {
  return post('/player/avatar-selection/', selection)
}

export async function getDailyChallenges() {
  return readDailyStatus(await request('/player/daily-challenges/'))
}

export async function claimDailyBonus(date) {
  const data = await post('/player/daily-challenges/claim/', { date })
  if (!data || ![0, DAILY_BONUS].includes(data.awardedCoins))
    throw new Error('Invalid daily reward.')
  return {
    awardedCoins: data.awardedCoins,
    daily: readDailyStatus(data.daily),
    rewards: readRewardSummary(data.rewards),
  }
}

export async function getParentChildren(signal) {
  return readParentChildren(
    await request('/parent/children/', { signal, cache: 'no-store' }),
  )
}

export async function getParentProgress(childId, signal) {
  if (!isChildId(childId)) throw new Error('Invalid child identifier.')
  return readParentReport(
    await request(`/parent/children/${childId}/progress/`, {
      signal,
      cache: 'no-store',
    }),
    childId,
  )
}

export async function getFamilyOverview(signal) {
  return readFamilyOverview(
    await request('/family/', { signal, cache: 'no-store' }),
  )
}

export async function createFamilyCode(password) {
  if (!isFamilyPassword(password)) throw new Error('Invalid password.')
  return readFamilyCode(await post('/family/code/', { password }))
}

export async function redeemFamilyCode(code, password) {
  if (!isFamilyCode(code) || !isFamilyPassword(password))
    throw new Error('Invalid family credentials.')
  const result = await post('/family/redeem/', { code, password })
  if (result?.status !== 'pending_review')
    throw new Error('Invalid family request.')
  return result.status
}

async function removeFamilyRelationship(kind, id, password) {
  if (!isFamilyId(id) || !isFamilyPassword(password))
    throw new Error('Invalid family relationship.')
  const result = await post(
    `/family/${kind === 'request' ? 'requests' : 'links'}/${id}/${kind === 'request' ? 'cancel' : 'revoke'}/`,
    { password },
  )
  if (result?.removed !== true) throw new Error('Invalid family response.')
  return true
}

export function cancelFamilyRequest(id, password) {
  return removeFamilyRelationship('request', id, password)
}

export function revokeFamilyLink(id, password) {
  return removeFamilyRelationship('link', id, password)
}
