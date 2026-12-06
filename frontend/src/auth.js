// Administrator session: the token from /api/auth/login and its expiry.
//
// Why sessionStorage: the token survives a page refresh, but is gone when the
// tab is closed, and it is not sent automatically with every request (so no
// CSRF). The trade-off: any script running on the page can read it, so an XSS
// bug could steal the token. An HttpOnly cookie cannot be read by scripts, but
// it is sent automatically, so it needs CSRF protection, and the API contract
// requires the "Authorization: Bearer" header anyway. We limit the XSS risk
// with a strict Content-Security-Policy (no inline or external scripts) and
// a short token lifetime.
import { reactive, computed } from 'vue'
import { postLogin, postLogout } from './api.js'

const STORAGE_KEY = 'zaapin-session'
export const SESSION_EXPIRED = 'Sesja wygasła, zaloguj się ponownie.'

function readStored() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? {}
  } catch {
    return {}
  }
}

const stored = readStored()

// Reactive state for the views. message explains why the user was logged out.
export const session = reactive({
  token: stored.token ?? null,
  username: stored.username ?? '',
  expiresAt: stored.expiresAt ?? 0, // ms since epoch
  message: '',
})

// Expiry is checked by getToken() before each admin request.
export const isLoggedIn = computed(() => session.token !== null)

export function clearSession(message = '') {
  session.token = null
  session.username = ''
  session.expiresAt = 0
  session.message = message
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage blocked - the in-memory state is cleared anyway.
  }
}

// The token, or null when there is none or it has expired.
export function getToken() {
  if (session.token && Date.now() >= session.expiresAt) {
    clearSession(SESSION_EXPIRED)
  }
  return session.token
}

// An old token left in storage after it expired.
if (session.token && Date.now() >= session.expiresAt) clearSession(SESSION_EXPIRED)

export async function login(username, password) {
  const data = await postLogin(username, password)
  session.token = data.accessToken
  session.username = username
  session.expiresAt = Date.now() + data.expiresIn * 1000
  session.message = ''
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ token: session.token, username, expiresAt: session.expiresAt }),
    )
  } catch {
    // Storage blocked - the session lasts until the page is reloaded.
  }
}

// The token is cleared even if the server does not answer.
export async function logout() {
  try {
    await postLogout()
  } catch {
    // Ignore: the token is dropped locally below.
  } finally {
    clearSession()
  }
}
