// Google Calendar via Google Identity Services (browser-only OAuth token flow).
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const SCOPE = 'https://www.googleapis.com/auth/calendar.events'
const TOKEN_KEY = 'focus-gcal-token'
const API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events'

export const gcalConfigured = !!CLIENT_ID

let gisPromise
function loadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (!gisPromise)
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = 'https://accounts.google.com/gsi/client'
      s.async = true
      s.onload = resolve
      s.onerror = () => {
        gisPromise = null
        reject(new Error('Could not load Google sign-in'))
      }
      document.head.appendChild(s)
    })
  return gisPromise
}

// Load the Google script ahead of time so the sign-in popup opens directly from the click.
export const preloadGis = () => {
  if (gcalConfigured) loadGis().catch(() => {})
}

export function getToken() {
  try {
    const t = JSON.parse(sessionStorage.getItem(TOKEN_KEY))
    return t && t.exp > Date.now() + 30_000 ? t.access_token : null
  } catch {
    return null
  }
}

function setToken(t) {
  try {
    if (t) sessionStorage.setItem(TOKEN_KEY, JSON.stringify(t))
    else sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore */
  }
}

export async function signIn() {
  if (!gcalConfigured) throw new Error('Google Client ID is not set')
  await loadGis()
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: (r) => {
        if (r.error) return reject(new Error(r.error_description || r.error))
        setToken({ access_token: r.access_token, exp: Date.now() + r.expires_in * 1000 })
        resolve()
      },
      error_callback: (e) => reject(new Error(e.message || 'Sign-in cancelled')),
    })
    client.requestAccessToken()
  })
}

export function signOut() {
  const t = getToken()
  if (t && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(t)
  setToken(null)
}

async function api(url, opts = {}) {
  const token = getToken()
  if (!token) throw new Error('Not signed in')
  const res = await fetch(url, {
    ...opts,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...opts.headers },
  })
  if (res.status === 401) {
    setToken(null)
    throw new Error('Google session expired — connect again')
  }
  if (!res.ok) throw new Error(`Google Calendar error ${res.status}`)
  return res.status === 204 ? null : res.json()
}

export async function listEvents(days = 14) {
  const now = new Date()
  const end = new Date(now.getTime() + days * 86400000)
  const q = new URLSearchParams({
    timeMin: now.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '50',
  })
  const data = await api(`${API}?${q}`)
  return data.items || []
}

export async function createEvent(task) {
  const start = new Date(`${task.date}T${task.time || '09:00'}`)
  const end = new Date(start.getTime() + (task.duration || 30) * 60000)
  const ev = await api(API, {
    method: 'POST',
    body: JSON.stringify({
      summary: `📚 ${task.title}`,
      description: task.subject ? `Subject: ${task.subject}\nAdded from Study Focus` : 'Added from Study Focus',
      start: { dateTime: start.toISOString() },
      end: { dateTime: end.toISOString() },
      reminders: task.remind
        ? { useDefault: false, overrides: [{ method: 'popup', minutes: Number(task.remind) }] }
        : { useDefault: true },
    }),
  })
  return ev.id
}
