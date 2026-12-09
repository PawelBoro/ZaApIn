// Small client for the API. Errors are thrown as Error objects with a
// readable message, the HTTP status and the field errors from Problem Details.
import { getToken, clearSession, SESSION_EXPIRED } from './auth.js'

// The free Render instance sleeps and needs about a minute to wake up.
const TIMEOUT_MS = 70_000

function apiError(message, status = 0, fieldErrors = []) {
  const error = new Error(message)
  error.status = status
  error.fieldErrors = fieldErrors // [{ field, message }]
  return error
}

// admin: true adds the Bearer token; a 401 then means the session is over.
async function request(method, path, { body, admin = false } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (admin) {
    const token = getToken()
    if (!token) throw apiError(SESSION_EXPIRED, 401)
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (error) {
    if (error.name === 'TimeoutError') {
      throw apiError('Serwer nie odpowiedział w ciągu 70 sekund.')
    }
    throw apiError('Brak połączenia z serwerem.')
  }

  if (response.status === 401 && admin) {
    clearSession(SESSION_EXPIRED)
    throw apiError(SESSION_EXPIRED, 401)
  }

  if (!response.ok) {
    // Errors come as Problem Details: { title, detail, status, errors }.
    let problem = {}
    try {
      problem = await response.json()
    } catch {
      // Not JSON (e.g. a proxy error page) - use the status only.
    }
    const status = problem.status ?? response.status
    const text = problem.detail ?? problem.title ?? response.statusText
    throw apiError(`Błąd ${status}: ${text}`, status, problem.errors ?? [])
  }

  return response.status === 204 ? null : response.json()
}

// Public data

export function getSeries() {
  return request('GET', '/api/series')
}

// Measurements are read-only in the whole UI on purpose (F3): only sensors
// send them (X-API-Key), and they disappear only together with their series.
// from/to are ISO strings (UTC, with Z); missing values mean no limit.
export function getMeasurements({ seriesIds, from, to } = {}) {
  const params = new URLSearchParams({ limit: '10000' })
  if (seriesIds?.length) params.set('series', seriesIds.join(','))
  if (from) params.set('from', from)
  if (to) params.set('to', to)
  return request('GET', `/api/measurements?${params}`)
}

// Authentication (used by auth.js)

export function postLogin(username, password) {
  return request('POST', '/api/auth/login', { body: { username, password } })
}

export function postLogout() {
  return request('POST', '/api/auth/logout', { admin: true })
}

export function changePassword(currentPassword, newPassword) {
  return request('PUT', '/api/auth/password', { body: { currentPassword, newPassword }, admin: true })
}

// Administration

export function createSeries(series) {
  return request('POST', '/api/series', { body: series, admin: true })
}

export function updateSeries(id, series) {
  return request('PUT', `/api/series/${id}`, { body: series, admin: true })
}

export function deleteSeries(id) {
  return request('DELETE', `/api/series/${id}`, { admin: true })
}

export function getSensors() {
  return request('GET', '/api/sensors', { admin: true })
}

export function createSensor(sensor) {
  return request('POST', '/api/sensors', { body: sensor, admin: true })
}

export function deleteSensor(id) {
  return request('DELETE', `/api/sensors/${id}`, { admin: true })
}
