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
