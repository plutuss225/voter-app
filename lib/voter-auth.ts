import { queryOptions } from '@tanstack/react-query'
import {
  clearStoredUserRole,
  getBackendUrl,
  getStoredVoterToken,
  getVoterAuthHeaders,
  setStoredUserRole,
  voterTokenStorageKey,
} from '@/lib/api-client'

export interface VoterProfile {
  id?: number | string
  epicNumber?: string
  fullName?: string
  partyId?: number | null
  partyCode?: string | null
  partyName?: string | null
  wardNo?: string | null
  wardName?: string | null
}

export interface VoterBackendEvent {
  id: number | string
  title?: string
  eventName?: string
  name?: string
  description?: string
  location?: string
  eventDate?: string
  startTime?: string
  category?: string
  imageUrl?: string | null
  isVisited?: boolean
}

export interface VoterEventsFilters {
  search?: string
  page?: number
  limit?: number
  fromDate?: string
  toDate?: string
}

export interface VoterEventsResponse {
  data: VoterBackendEvent[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
}

export class VoterAuthError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'VoterAuthError'
  }
}

function getErrorMessage(payload: unknown): string | null {
  if (typeof payload === 'object' && payload !== null) {
    if ('message' in payload && typeof payload.message === 'string' && payload.message.trim()) {
      return payload.message
    }
    if ('error' in payload && typeof payload.error === 'string' && payload.error.trim()) {
      return payload.error
    }
  }
  return null
}

export async function loginVoter(voterId: string): Promise<{ token: string; voter: VoterProfile }> {
  const response = await fetch(getBackendUrl('/voters/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ voterId: voterId.trim() }),
  })

  const text = await response.text()
  let body: unknown = text
  if (text && response.headers.get('content-type')?.includes('json')) {
    try {
      body = JSON.parse(text)
    } catch {
      body = text
    }
  }

  if (!response.ok) {
    throw new VoterAuthError(
      getErrorMessage(body) ?? `Voter sign-in failed with status ${response.status}.`,
      response.status,
    )
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    !('token' in body) ||
    typeof body.token !== 'string' ||
    !body.token
  ) {
    throw new VoterAuthError('The voter sign-in service returned no authentication token.', 502)
  }

  window.localStorage.setItem(voterTokenStorageKey, body.token)
  setStoredUserRole('role' in body && body.role ? body.role : 'voter')
  const voter =
    'voter' in body && typeof body.voter === 'object' && body.voter !== null
      ? (body.voter as VoterProfile)
      : {}

  return { token: body.token, voter }
}

export function logoutVoter() {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(voterTokenStorageKey)
    clearStoredUserRole()
  }
}

async function fetchVoterMe(): Promise<VoterProfile> {
  const token = getStoredVoterToken()
  if (!token) {
    throw new VoterAuthError('Please sign in as a voter.', 401)
  }

  const response = await fetch(getBackendUrl('/voters/me'), {
    headers: getVoterAuthHeaders(),
    cache: 'no-store',
  })

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401) {
      logoutVoter()
    }
    throw new VoterAuthError(
      getErrorMessage(body) ?? 'Unable to load voter profile.',
      response.status,
    )
  }

  const voter =
    typeof body === 'object' && body !== null && 'voter' in body ? body.voter : body
  return (voter ?? {}) as VoterProfile
}

async function fetchVoterEvents(filters: VoterEventsFilters = {}): Promise<VoterEventsResponse> {
  const token = getStoredVoterToken()
  if (!token) {
    throw new VoterAuthError('Please sign in as a voter.', 401)
  }

  const params = new URLSearchParams()
  if (filters.search?.trim()) params.set('search', filters.search.trim())
  if (filters.page) params.set('page', String(filters.page))
  if (filters.limit) params.set('limit', String(filters.limit))
  if (filters.fromDate?.trim()) params.set('fromDate', filters.fromDate.trim())
  if (filters.toDate?.trim()) params.set('toDate', filters.toDate.trim())

  const qs = params.toString()
  const response = await fetch(getBackendUrl(`/voters/events${qs ? `?${qs}` : ''}`), {
    headers: getVoterAuthHeaders(),
    cache: 'no-store',
  })

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401) {
      logoutVoter()
    }
    throw new VoterAuthError(
      getErrorMessage(body) ?? 'Unable to load voter events.',
      response.status,
    )
  }

  const rawList =
    typeof body === 'object' && body !== null && 'data' in body && Array.isArray(body.data)
      ? (body.data as VoterBackendEvent[])
      : Array.isArray(body)
        ? (body as VoterBackendEvent[])
        : []

  const filteredList = rawList.filter((ev) => {
    if (!ev.eventDate) return true
    const dateStr = String(ev.eventDate).slice(0, 10)
    if (filters.fromDate && dateStr < filters.fromDate) return false
    if (filters.toDate && dateStr > filters.toDate) return false
    return true
  })

  const rawPag =
    typeof body === 'object' && body !== null && 'pagination' in body && typeof body.pagination === 'object' && body.pagination !== null
      ? (body.pagination as Record<string, unknown>)
      : {}

  const page = Number(rawPag.page ?? filters.page ?? 1)
  const limit = Number(rawPag.limit ?? filters.limit ?? 10)
  const total = Number(rawPag.total ?? filteredList.length)
  const totalPages = Number(rawPag.totalPages ?? Math.max(1, Math.ceil(total / limit)))

  return {
    data: filteredList,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: Boolean(rawPag.hasNextPage ?? page < totalPages),
      hasPrevPage: Boolean(rawPag.hasPrevPage ?? page > 1),
    },
  }
}

export async function visitVoterEvent(eventId: string | number): Promise<unknown> {
  const token = getStoredVoterToken()
  if (!token) {
    throw new VoterAuthError('Please sign in as a voter.', 401)
  }

  const response = await fetch(getBackendUrl(`/voters/events/${encodeURIComponent(String(eventId))}/visit`), {
    method: 'POST',
    headers: getVoterAuthHeaders({ 'Content-Type': 'application/json' }),
  })

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new VoterAuthError(
      getErrorMessage(body) ?? 'Unable to mark event as visited.',
      response.status,
    )
  }

  return body
}

export const voterMeQueryOptions = queryOptions<VoterProfile, Error>({
  queryKey: ['voter-me'],
  queryFn: fetchVoterMe,
  retry: false,
})

export function voterEventsPaginatedQueryOptions(filters: VoterEventsFilters = {}) {
  return queryOptions<VoterEventsResponse, Error>({
    queryKey: ['voter-events', filters] as const,
    queryFn: () => fetchVoterEvents(filters),
    retry: false,
  })
}

export const voterEventsQueryOptions = voterEventsPaginatedQueryOptions()
