export const fieldExecutiveTokenStorageKey = 'field-executive-token'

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

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getStoredAuthToken()
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  }
}
