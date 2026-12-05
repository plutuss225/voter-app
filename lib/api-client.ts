export const fieldExecutiveTokenStorageKey = 'field-executive-token'
export const voterTokenStorageKey = 'voter-token'
export const appLanguageStorageKey = 'app-language'

export function getBackendUrl(path: string): string {
  const baseUrl = (
    process.env.NEXT_PUBLIC_API_BASE_URL?.trim() || 'http://localhost:5000/api'
  ).replace(/\/+$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${baseUrl}${normalizedPath}`
}

export function getStoredAuthToken(): string | null {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(fieldExecutiveTokenStorageKey)
}

export function getStoredVoterToken(): string | null {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(voterTokenStorageKey)
}

export function getStoredLanguage(): 'en' | 'mr' {
  if (typeof window === 'undefined') return 'en'
  const lang = window.localStorage.getItem(appLanguageStorageKey)
  return lang === 'mr' ? 'mr' : 'en'
}

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getStoredAuthToken()
  const lang = getStoredLanguage()
  return {
    'x-lang': lang,
    'Accept-Language': lang,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  }
}

export function getVoterAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getStoredVoterToken()
  const lang = getStoredLanguage()
  return {
    'x-lang': lang,
    'Accept-Language': lang,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  }
}
