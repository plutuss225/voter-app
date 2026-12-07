export const fieldExecutiveTokenStorageKey = 'field-executive-token'
export const voterTokenStorageKey = 'voter-token'
export const userRoleStorageKey = 'user-role'
export const appLanguageStorageKey = 'app-language'

export const STAFF_ROLES = [
  'field_executive',
  'event_executive',
  'pr_office_executive',
] as const

export type StaffRole = (typeof STAFF_ROLES)[number]
export type UserRole = StaffRole | 'voter'

const STAFF_ROLE_LABELS: Record<UserRole, string> = {
  field_executive: 'Field Executive',
  event_executive: 'Event Executive',
  pr_office_executive: 'PR Office Executive',
  voter: 'Voter',
}

const VALID_USER_ROLES = new Set<string>([...STAFF_ROLES, 'voter'])

/**
 * Normalizes a role string received from the backend or localStorage.
 * Returns null if the value is not a recognized role.
 */
export function normalizeUserRole(role: unknown): UserRole | null {
  if (typeof role !== 'string') return null
  const normalized = role.trim().toLowerCase().replace(/[\s-]+/g, '_')
  if (!normalized) return null
  return VALID_USER_ROLES.has(normalized) ? (normalized as UserRole) : null
}

export function getStoredUserRole(): UserRole | null {
  if (typeof window === 'undefined') return null
  return normalizeUserRole(window.localStorage.getItem(userRoleStorageKey))
}

export function setStoredUserRole(role: unknown): UserRole | null {
  const normalized = normalizeUserRole(role)
  if (typeof window === 'undefined') return normalized
  if (normalized) {
    window.localStorage.setItem(userRoleStorageKey, normalized)
  } else {
    window.localStorage.removeItem(userRoleStorageKey)
  }
  return normalized
}

export function clearStoredUserRole(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(userRoleStorageKey)
}

export function clearExecutiveAuthStorage(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(fieldExecutiveTokenStorageKey)
  window.localStorage.removeItem(userRoleStorageKey)
}

export function getUserRoleLabel(role: unknown): string {
  const normalized = normalizeUserRole(role)
  return normalized ? STAFF_ROLE_LABELS[normalized] : 'Field Executive'
}

export function hasExecutiveRole(
  allowedRoles: readonly StaffRole[],
  role: UserRole | null = getStoredUserRole(),
): boolean {
  if (!role || role === 'voter') return false
  return allowedRoles.includes(role)
}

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
