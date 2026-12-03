const TOKEN_KEY = 'finans_auth_token_v1'

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getAuthToken()
  let activeLocale = 'kaa-cyrl'
  try {
    activeLocale = localStorage.getItem('finans_locale_v1') || 'kaa-cyrl'
  } catch {
    // ignore
  }
  const headers = {
    'Content-Type': 'application/json',
    'X-Locale': activeLocale,
    ...(options.headers || {}),
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(path, {
    ...options,
    headers,
  })

  const isJson = (res.headers.get('content-type') || '').includes('application/json')
  const data = isJson ? await res.json() : null

  if (!res.ok) {
    const err = new Error(data?.error || `Сервер қәтелиги (${res.status})`)
    err.status = res.status
    err.data = data
    throw err
  }

  return data
}

export function apiHealth() {
  return request('/api/health')
}

export function apiGetBankRates(refresh = false) {
  return request(`/api/rates${refresh ? '?refresh=1' : ''}`)
}

export function apiGetUsdRate(refresh = false) {
  return request(`/api/rates/usd${refresh ? '?refresh=1' : ''}`)
}

export function apiRegister(payload) {
  return request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function apiLogin(payload) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function apiDemoLogin() {
  return request('/api/auth/demo', {
    method: 'POST',
  })
}

export function apiMe() {
  return request('/api/auth/me')
}

export function apiListProjects() {
  return request('/api/projects')
}

export function apiCreateProject(payload) {
  return request('/api/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function apiGetProject(id) {
  return request(`/api/projects/${id}`)
}

export function apiUpdateProject(id, payload) {
  return request(`/api/projects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function apiDeleteProject(id) {
  return request(`/api/projects/${id}`, {
    method: 'DELETE',
  })
}

export function apiListSnapshots(projectId) {
  return request(`/api/projects/${projectId}/snapshots`)
}

export function apiCreateSnapshot(projectId, label) {
  return request(`/api/projects/${projectId}/snapshots`, {
    method: 'POST',
    body: JSON.stringify({ label }),
  })
}

export function apiRestoreSnapshot(projectId, snapshotId) {
  return request(`/api/projects/${projectId}/snapshots/${snapshotId}/restore`, {
    method: 'POST',
  })
}

export function apiDeleteSnapshot(projectId, snapshotId) {
  return request(`/api/projects/${projectId}/snapshots/${snapshotId}`, {
    method: 'DELETE',
  })
}
