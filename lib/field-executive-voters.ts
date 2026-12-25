import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import {
  clearExecutiveAuthStorage,
  getBackendUrl,
  getStoredLanguage,
} from '@/lib/api-client'
import { fieldExecutiveTokenStorageKey } from '@/lib/field-executive-party'

export interface ExecutiveVoterFamily {
  id?: number | string | null
  familyCode?: string | null
  headName?: string | null
  houseNo?: string | null
  addressLine?: string | null
  wardNo?: string | null
  pollingBooth?: string | null
  constituency?: string | null
  city?: string | null
  state?: string | null
  pincode?: string | null
  memberCount?: number | null
}

export interface ExecutiveVoter {
  villageLocal?: string | null
  id: number | string
  wardId?: number | string | null
  wardNo?: string | null
  wardName?: string | null
  familyId?: number | string | null
  epicNumber?: string | null
  fullName: string
  relationType?: string | null
  relativeName?: string | null
  relationshipToHead?: string | null
  gender?: string | null
  age?: number | null
  dateOfBirth?: string | null
  mobile?: string | null
  partNumber?: string | null
  serialNumber?: number | string | null
  colorCode?: string | null
  status?: string | null
  voterCondition?: string | null
  isVisited?: boolean | null
  isVip?: boolean | null
  totalPrVisitCount?: number | null
  prVisitReasons?: string[]
  eventVisitCount?: number | null
  visitedEventIds?: number[]
  family?: ExecutiveVoterFamily | null
  createdAt?: string | null
}

export interface ExecutiveVoterFamilyWithMembers extends ExecutiveVoterFamily {
  members: ExecutiveVoter[]
}

export interface ExecutiveVoterDetail extends ExecutiveVoter {
  family: ExecutiveVoterFamilyWithMembers | null
}

export interface ExecutiveVoterWardInfo {
  id?: number | string | null
  partyCode?: string | null
  wardNo?: string | null
  wardName?: string | null
}

export interface ExecutiveEventOption {
  id: number
  partyId?: number | null
  partyCode?: string | null
  eventName: string
  place?: string | null
  location?: string | null
  eventDate?: string | null
  description?: string | null
  visitedAt?: string | null
}

export type VoterVisitedEvent = ExecutiveEventOption

export interface VoterVisitedEventsResponse {
  voterId: number | string
  eventVisitCount: number
  visitedEventIds: number[]
  events: VoterVisitedEvent[]
}

export interface ScrollPaginationMeta {
  page: number
  limit: number
  offset: number
  total: number | null
  totalPages: number | null
  hasMore: boolean
  hasNextPage: boolean
  hasPrevPage: boolean
  nextPage: number | null
  nextOffset: number | null
  nextLimit: number | null
}

export interface ExecutiveVoterScrollResponse {
  ward: ExecutiveVoterWardInfo | null
  data: ExecutiveVoter[]
  pagination: ScrollPaginationMeta
}

export interface FetchExecutiveVotersFilters {
  wardName?: string
  wardNo?: string
  search?: string
  status?: string
  colorCode?: string
  area?: string
}

export interface ExecutiveVoterPageParam {
  page: number
  offset: number
  limit: number
}

export class FieldExecutiveVotersError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'FieldExecutiveVotersError'
  }
}

export const INITIAL_VOTERS_LIMIT = 20
export const SUBSEQUENT_VOTERS_LIMIT = 10

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toOptionalNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function toOptionalString(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return null
}

function getErrorMessage(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value

  if (isRecord(value)) {
    if (typeof value.message === 'string' && value.message.trim()) {
      return value.message
    }
    if (typeof value.error === 'string' && value.error.trim()) {
      return value.error
    }
  }

  return null
}

function normalizeVoter(raw: unknown): ExecutiveVoter | null {
  if (!isRecord(raw)) return null

  const id =
    raw.id !== undefined && raw.id !== null
      ? (raw.id as number | string)
      : toOptionalString(raw.epicNumber)
  if (id === null || id === undefined || id === '') return null

  const fullName =
    toOptionalString(raw.fullName) ?? toOptionalString(raw.name) ?? 'Unknown Voter'

  const family = isRecord(raw.family)
    ? {
      ...(raw.family as ExecutiveVoterFamily),
      memberCount: toOptionalNumber(raw.family.memberCount),
    }
    : null

  return {
    id,
    wardId: (raw.wardId as number | string | null | undefined) ?? null,
    wardNo: toOptionalString(raw.wardNo),
    wardName: toOptionalString(raw.wardName),
    villageLocal: toOptionalString(
      raw.area ?? raw.villageLocal ?? raw.VILLAGE_LOCAL ?? raw.village_local ?? raw.addressLine,
    ),
    familyId: (raw.familyId as number | string | null | undefined) ?? null,
    epicNumber: toOptionalString(raw.epicNumber),
    fullName,
    relationType: toOptionalString(raw.relationType),
    relativeName: toOptionalString(raw.relativeName),
    relationshipToHead: toOptionalString(raw.relationshipToHead),
    gender: toOptionalString(raw.gender),
    age: toOptionalNumber(raw.age),
    dateOfBirth: toOptionalString(raw.dateOfBirth),
    mobile: toOptionalString(raw.mobile),
    partNumber: toOptionalString(raw.partNumber),
    serialNumber: (raw.serialNumber as number | string | null | undefined) ?? null,
    colorCode: toOptionalString(raw.colorCode),
    status: toOptionalString(raw.status),
    voterCondition: toOptionalString(raw.voterCondition),
    isVisited: typeof raw.isVisited === 'boolean' ? raw.isVisited : null,
    isVip: typeof raw.isVip === 'boolean' ? raw.isVip : null,
    totalPrVisitCount: toOptionalNumber(raw.total_pr_visit_count ?? raw.totalPrVisitCount),
    prVisitReasons: Array.isArray(raw.pr_visit_reasons ?? raw.prVisitReasons)
      ? ((raw.pr_visit_reasons ?? raw.prVisitReasons) as unknown[])
          .map((item) => toOptionalString(item))
          .filter((item): item is string => Boolean(item && item.trim()))
      : undefined,
    eventVisitCount: toOptionalNumber(raw.event_visit_count ?? raw.eventVisitCount),
    visitedEventIds: Array.isArray(raw.visited_event_ids ?? raw.visitedEventIds)
      ? ((raw.visited_event_ids ?? raw.visitedEventIds) as unknown[])
          .map((item) => toOptionalNumber(item))
          .filter((item): item is number => item !== null && Number.isInteger(item) && item > 0)
      : undefined,
    family,
    createdAt: toOptionalString(raw.createdAt),
  }
}

function normalizePagination(
  raw: unknown,
  requested: ExecutiveVoterPageParam,
  receivedCount: number,
): ScrollPaginationMeta {
  const meta = isRecord(raw) ? raw : {}
  const page = toOptionalNumber(meta.page) ?? requested.page
  const limit = toOptionalNumber(meta.limit) ?? requested.limit
  const offset = toOptionalNumber(meta.offset) ?? requested.offset
  const total = toOptionalNumber(meta.total)
  const totalPages = toOptionalNumber(meta.totalPages)

  const explicitHasMore =
    typeof meta.hasMore === 'boolean'
      ? meta.hasMore
      : typeof meta.hasNextPage === 'boolean'
        ? meta.hasNextPage
        : null

  const inferredHasMore =
    receivedCount === 0
      ? false
      : explicitHasMore !== null
        ? explicitHasMore
        : total !== null
          ? offset + receivedCount < total
          : receivedCount >= limit

  const nextOffset =
    toOptionalNumber(meta.nextOffset) ??
    (inferredHasMore ? offset + receivedCount : null)
  const nextPage =
    toOptionalNumber(meta.nextPage) ?? (inferredHasMore ? page + 1 : null)
  const nextLimit =
    toOptionalNumber(meta.nextLimit) ??
    (inferredHasMore ? SUBSEQUENT_VOTERS_LIMIT : null)

  return {
    page,
    limit,
    offset,
    total,
    totalPages,
    hasMore: inferredHasMore,
    hasNextPage: inferredHasMore,
    hasPrevPage:
      typeof meta.hasPrevPage === 'boolean' ? meta.hasPrevPage : page > 1,
    nextPage,
    nextOffset,
    nextLimit,
  }
}

export async function fetchExecutiveVotersPage(
  filters: FetchExecutiveVotersFilters,
  pageParam: ExecutiveVoterPageParam,
  signal?: AbortSignal,
): Promise<ExecutiveVoterScrollResponse> {
  const params = new URLSearchParams()
  if (filters.wardNo?.trim()) {
    params.set('wardNo', filters.wardNo.trim())
  } else if (filters.wardName?.trim()) {
    params.set('wardName', filters.wardName.trim())
  }
  params.set('page', String(pageParam.page))
  params.set('offset', String(pageParam.offset))
  params.set('limit', String(pageParam.limit))

  if (filters.search?.trim()) {
    params.set('search', filters.search.trim())
  }
  if (filters.status?.trim()) {
    params.set('status', filters.status.trim())
  }
  if (filters.colorCode?.trim()) {
    params.set('colorCode', filters.colorCode.trim())
  }
  if (filters.area?.trim()) {
    params.set('area', filters.area.trim())
  }
  params.set('lang', getStoredLanguage())

  const headers: HeadersInit = {}
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(fieldExecutiveTokenStorageKey)
    if (token) {
      headers.Authorization = `Bearer ${token}`
      headers['x-lang'] = getStoredLanguage()
    }
  }

  let response: Response
  try {
    response = await fetch(getBackendUrl(`/field-executives/voters?${params.toString()}`), {
      headers,
      cache: 'no-store',
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new FieldExecutiveVotersError(
      'Unable to reach the voter records service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveVotersError(
      'The voter records service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      clearExecutiveAuthStorage()
    }

    throw new FieldExecutiveVotersError(
      getErrorMessage(responseBody) ??
      `Could not load voter records (status ${response.status}).`,
      response.status,
    )
  }

  const payload =
    isRecord(responseBody) && isRecord(responseBody.data)
      ? responseBody.data
      : responseBody

  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new FieldExecutiveVotersError(
      'The voter records service returned an invalid response.',
      502,
    )
  }

  const voters = payload.data
    .map(normalizeVoter)
    .filter((voter): voter is ExecutiveVoter => voter !== null)

  const pagination = normalizePagination(
    payload.pagination,
    pageParam,
    voters.length,
  )

  const ward = isRecord(payload.ward)
    ? (payload.ward as ExecutiveVoterWardInfo)
    : null

  return {
    ward,
    data: voters,
    pagination,
  }
}

export function fieldExecutiveVotersInfiniteQueryOptions(
  filters: FetchExecutiveVotersFilters,
) {
  const normalizedFilters: FetchExecutiveVotersFilters = {
    wardNo: filters.wardNo?.trim() || undefined,
    wardName: filters.wardName?.trim() || '',
    search: filters.search?.trim() || '',
    status: filters.status?.trim() || '',
    colorCode: filters.colorCode?.trim() || '',
    area: filters.area?.trim() || '',
  }

  return infiniteQueryOptions({
    queryKey: ['field-executive-voters', normalizedFilters] as const,
    initialPageParam: {
      page: 1,
      offset: 0,
      limit: INITIAL_VOTERS_LIMIT,
    } satisfies ExecutiveVoterPageParam,
    queryFn: ({ pageParam, signal }) =>
      fetchExecutiveVotersPage(normalizedFilters, pageParam, signal),
    getNextPageParam: (lastPage) => {
      if (
        !lastPage.pagination.hasMore ||
        !lastPage.pagination.hasNextPage ||
        lastPage.data.length === 0
      ) {
        return undefined
      }

      const nextPage =
        lastPage.pagination.nextPage ?? lastPage.pagination.page + 1
      const nextOffset =
        lastPage.pagination.nextOffset ??
        lastPage.pagination.offset + lastPage.data.length
      const nextLimit =
        lastPage.pagination.nextLimit ?? SUBSEQUENT_VOTERS_LIMIT

      return {
        page: nextPage,
        offset: nextOffset,
        limit: nextLimit,
      } satisfies ExecutiveVoterPageParam
    },
    staleTime: 0,
    retry: (failureCount, error) =>
      !(error instanceof FieldExecutiveVotersError && error.status === 401) &&
      failureCount < 1,
  })
}

export async function getVoterDetails(
  id: string | number,
  signal?: AbortSignal,
): Promise<ExecutiveVoterDetail> {
  const voterId = String(id ?? '').trim()
  if (!voterId) {
    throw new FieldExecutiveVotersError('Voter ID is required.', 400)
  }

  const headers: HeadersInit = {}
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(fieldExecutiveTokenStorageKey)
    if (token) {
      headers.Authorization = `Bearer ${token}`
      headers['x-lang'] = getStoredLanguage()
    }
  }

  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/voters/${encodeURIComponent(voterId)}`),
      {
        headers,
        cache: 'no-store',
        signal,
      },
    )
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new FieldExecutiveVotersError(
      'Unable to reach the voter details service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveVotersError(
      'The voter details service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      clearExecutiveAuthStorage()
    }

    throw new FieldExecutiveVotersError(
      getErrorMessage(responseBody) ??
      `Could not load voter details (status ${response.status}).`,
      response.status,
    )
  }

  return parseVoterDetailPayload(responseBody)
}

function parseVoterDetailPayload(responseBody: unknown): ExecutiveVoterDetail {
  const payload =
    isRecord(responseBody) && isRecord(responseBody.data)
      ? responseBody.data
      : responseBody

  const baseVoter = normalizeVoter(payload)
  if (!baseVoter || !isRecord(payload)) {
    throw new FieldExecutiveVotersError(
      'The voter details service returned an invalid response.',
      502,
    )
  }

  let familyWithMembers: ExecutiveVoterFamilyWithMembers | null = null
  if (isRecord(payload.family)) {
    const rawMembers = Array.isArray(payload.family.members)
      ? payload.family.members
      : []

    const members = rawMembers
      .map((member): ExecutiveVoter | null => {
        const normalized = normalizeVoter(member)
        if (!normalized) return null
        // Avoid infinitely nested family objects on member records
        return { ...normalized, family: null }
      })
      .filter((member): member is ExecutiveVoter => member !== null)

    familyWithMembers = {
      ...(payload.family as ExecutiveVoterFamily),
      memberCount: toOptionalNumber(payload.family.memberCount),
      members,
    }
  }

  return {
    ...baseVoter,
    family: familyWithMembers,
  }
}

function getAuthHeaders(): HeadersInit {
  const headers: HeadersInit = {}
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(fieldExecutiveTokenStorageKey)
    if (token) {
      headers.Authorization = `Bearer ${token}`
      headers['x-lang'] = getStoredLanguage()
    }
  }
  return headers
}

const COLOR_STATUS_MAP: Record<string, string> = {
  green: 'loyal',
  red: 'opponent',
  yellow: 'doubted',
  white: 'other',
}

export async function updateVoterStatus(
  id: string | number,
  colorId: string,
  primaryStatusColorId?: string,
): Promise<ExecutiveVoterDetail> {
  const voterId = String(id ?? '').trim()
  if (!voterId) {
    throw new FieldExecutiveVotersError('Voter ID is required.', 400)
  }

  const normalizedColor = colorId.toLowerCase() === 'chocolaty' ? 'chocolate' : colorId.toLowerCase()
  const statusSource = primaryStatusColorId?.toLowerCase() ?? normalizedColor
  const status = COLOR_STATUS_MAP[statusSource] ?? statusSource

  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/voters/${encodeURIComponent(voterId)}/status`),
      {
        method: 'PATCH',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          colorCode: normalizedColor,
          status,
          applyToFamily: true,
        }),
        cache: 'no-store',
      },
    )
  } catch {
    throw new FieldExecutiveVotersError(
      'Unable to reach the voter status service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveVotersError(
      'The voter status service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      clearExecutiveAuthStorage()
    }
    throw new FieldExecutiveVotersError(
      getErrorMessage(responseBody) ??
      `Could not update voter status (status ${response.status}).`,
      response.status,
    )
  }

  return parseVoterDetailPayload(responseBody)
}

export async function updateVoterVip(
  id: string | number,
  isVip: boolean,
): Promise<ExecutiveVoterDetail> {
  const voterId = String(id ?? '').trim()
  if (!voterId) {
    throw new FieldExecutiveVotersError('Voter ID is required.', 400)
  }

  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/voters/${encodeURIComponent(voterId)}/vip`),
      {
        method: 'PATCH',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isVip }),
        cache: 'no-store',
      },
    )
  } catch {
    throw new FieldExecutiveVotersError(
      'Unable to reach the VIP update service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveVotersError(
      'The VIP update service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      clearExecutiveAuthStorage()
    }
    throw new FieldExecutiveVotersError(
      getErrorMessage(responseBody) ??
      `Could not update VIP status (status ${response.status}).`,
      response.status,
    )
  }

  return parseVoterDetailPayload(responseBody)
}

export type VoterConditionValue = 'shifted' | 'dead' | 'active' | 'none'

export async function updateVoterCondition(
  id: string | number,
  condition: VoterConditionValue | null,
): Promise<ExecutiveVoterDetail> {
  const voterId = String(id ?? '').trim()
  if (!voterId) {
    throw new FieldExecutiveVotersError('Voter ID is required.', 400)
  }

  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/voters/${encodeURIComponent(voterId)}/condition`),
      {
        method: 'PATCH',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ condition }),
        cache: 'no-store',
      },
    )
  } catch {
    throw new FieldExecutiveVotersError(
      'Unable to reach the voter condition service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveVotersError(
      'The voter condition service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      clearExecutiveAuthStorage()
    }
    throw new FieldExecutiveVotersError(
      getErrorMessage(responseBody) ??
        `Could not update voter condition (status ${response.status}).`,
      response.status,
    )
  }

  return parseVoterDetailPayload(responseBody)
}

export function fieldExecutiveVoterDetailQueryOptions(id: string) {
  const voterId = id.trim()

  return queryOptions<ExecutiveVoterDetail, FieldExecutiveVotersError>({
    queryKey: ['field-executive-voter-detail', voterId] as const,
    enabled: Boolean(voterId),
    queryFn: ({ signal }) => getVoterDetails(voterId, signal),
    staleTime: 0,
    retry: (failureCount, error) =>
      !(
        error instanceof FieldExecutiveVotersError &&
        (error.status === 400 ||
          error.status === 401 ||
          error.status === 403 ||
          error.status === 404)
      ) && failureCount < 1,
  })
}


export interface ExecutiveVoterMismatchInput {
  mobileNo?: string
  whatsappNo?: string
  position?: string
  newAddress?: string
  society?: string
  flatNo?: string
  email?: string
  dob?: string
  moreInfo1?: string
  moreInfo2?: string
  moreInfo3?: string
}

export async function createExecutiveVoterMismatch(
  voterId: string,
  input: ExecutiveVoterMismatchInput,
): Promise<unknown> {
  const token =
    typeof window !== 'undefined'
      ? window.localStorage.getItem(fieldExecutiveTokenStorageKey)
      : null

  if (!token) {
    throw new FieldExecutiveVotersError('Please sign in to submit mismatch details.', 401)
  }

  const response = await fetch(
    getBackendUrl(`/field-executives/voters/${encodeURIComponent(voterId)}/mismatch`),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'x-lang': getStoredLanguage(),
      },
      body: JSON.stringify(input),
    },
  )

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new FieldExecutiveVotersError(
      getErrorMessage(body) ?? `Could not submit mismatch details (status ${response.status}).`,
      response.status,
    )
  }

  return body
}

async function patchExecutiveVoterVisit(
  path: string,
  serviceLabel: string,
  payload?: Record<string, unknown>,
): Promise<ExecutiveVoterDetail> {
  let response: Response
  try {
    response = await fetch(getBackendUrl(path), {
      method: 'PATCH',
      headers: {
        ...getAuthHeaders(),
        ...(payload ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
      cache: 'no-store',
    })
  } catch {
    throw new FieldExecutiveVotersError(`Unable to reach the ${serviceLabel} service.`, 502)
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveVotersError(
      `The ${serviceLabel} service returned an invalid response.`,
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      clearExecutiveAuthStorage()
    }
    throw new FieldExecutiveVotersError(
      getErrorMessage(responseBody) ??
        `Could not update ${serviceLabel} (status ${response.status}).`,
      response.status,
    )
  }

  return parseVoterDetailPayload(responseBody)
}

export async function incrementPrOfficeVisit(
  id: string | number,
  reason?: string,
): Promise<ExecutiveVoterDetail> {
  const voterId = String(id ?? '').trim()
  if (!voterId) {
    throw new FieldExecutiveVotersError('Voter ID is required.', 400)
  }
  const trimmedReason = typeof reason === 'string' ? reason.trim() : ''
  const payload = trimmedReason ? { reason: trimmedReason } : undefined
  return patchExecutiveVoterVisit(
    `/field-executives/voters/${encodeURIComponent(voterId)}/pr-office-visit`,
    'PR office visit',
    payload,
  )
}

export async function recordExecutiveEventVisit(
  id: string | number,
  eventId?: number,
): Promise<ExecutiveVoterDetail> {
  const voterId = String(id ?? '').trim()
  if (!voterId) {
    throw new FieldExecutiveVotersError('Voter ID is required.', 400)
  }
  const payload =
    typeof eventId === 'number' && Number.isInteger(eventId) && eventId > 0
      ? { eventId }
      : undefined
  return patchExecutiveVoterVisit(
    `/field-executives/voters/${encodeURIComponent(voterId)}/event-visit`,
    'event visit',
    payload,
  )
}

function normalizeExecutiveEvent(raw: unknown): ExecutiveEventOption | null {
  if (!isRecord(raw)) return null
  const id = toOptionalNumber(raw.id)
  if (id === null || !Number.isInteger(id) || id <= 0) return null
  const eventName =
    toOptionalString(raw.eventName) ?? toOptionalString(raw.name) ?? `Event #${id}`

  return {
    id,
    partyId: toOptionalNumber(raw.partyId),
    partyCode: toOptionalString(raw.partyCode),
    eventName,
    place: toOptionalString(raw.place),
    location: toOptionalString(raw.location),
    eventDate: toOptionalString(raw.eventDate),
    description: toOptionalString(raw.description),
    visitedAt: toOptionalString(raw.visitedAt),
  }
}

export async function fetchExecutiveEvents(
  search?: string,
  signal?: AbortSignal,
): Promise<ExecutiveEventOption[]> {
  const params = new URLSearchParams()
  if (search?.trim()) {
    params.set('search', search.trim())
  }
  const qs = params.toString()

  let response: Response
  try {
    response = await fetch(getBackendUrl(`/field-executives/events${qs ? `?${qs}` : ''}`), {
      headers: getAuthHeaders(),
      cache: 'no-store',
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new FieldExecutiveVotersError('Unable to reach the events service.', 502)
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveVotersError(
      'The events service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      clearExecutiveAuthStorage()
    }
    throw new FieldExecutiveVotersError(
      getErrorMessage(responseBody) ??
        `Could not load active events (status ${response.status}).`,
      response.status,
    )
  }

  const rawEvents = isRecord(responseBody)
    ? Array.isArray(responseBody.events)
      ? responseBody.events
      : Array.isArray(responseBody.data)
        ? responseBody.data
        : []
    : Array.isArray(responseBody)
      ? responseBody
      : []

  return rawEvents
    .map(normalizeExecutiveEvent)
    .filter((item): item is ExecutiveEventOption => item !== null)
}

export function executiveEventsQueryOptions(search?: string, enabled = true) {
  const trimmedSearch = search?.trim() ?? ''
  return queryOptions<ExecutiveEventOption[], FieldExecutiveVotersError>({
    queryKey: ['field-executive-events', trimmedSearch] as const,
    enabled,
    queryFn: ({ signal }) => fetchExecutiveEvents(trimmedSearch, signal),
    staleTime: 0,
    refetchOnMount: 'always',
    retry: (failureCount, error) =>
      !(
        error instanceof FieldExecutiveVotersError &&
        (error.status === 401 || error.status === 403)
      ) && failureCount < 1,
  })
}

export async function fetchVoterVisitedEvents(
  id: string | number,
  signal?: AbortSignal,
): Promise<VoterVisitedEventsResponse> {
  const voterId = String(id ?? '').trim()
  if (!voterId) {
    throw new FieldExecutiveVotersError('Voter ID is required.', 400)
  }

  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/voters/${encodeURIComponent(voterId)}/events`),
      {
        headers: getAuthHeaders(),
        cache: 'no-store',
        signal,
      },
    )
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new FieldExecutiveVotersError('Unable to reach the voter events service.', 502)
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveVotersError(
      'The voter events service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      clearExecutiveAuthStorage()
    }
    throw new FieldExecutiveVotersError(
      getErrorMessage(responseBody) ??
        `Could not load visited events (status ${response.status}).`,
      response.status,
    )
  }

  const record = isRecord(responseBody) ? responseBody : {}
  const rawEvents = Array.isArray(record.events)
    ? record.events
    : Array.isArray(record.data)
      ? record.data
      : []
  const events = rawEvents
    .map(normalizeExecutiveEvent)
    .filter((item): item is VoterVisitedEvent => item !== null)

  const visitedEventIds = Array.isArray(record.visited_event_ids ?? record.visitedEventIds)
    ? ((record.visited_event_ids ?? record.visitedEventIds) as unknown[])
        .map((item) => toOptionalNumber(item))
        .filter((item): item is number => item !== null && Number.isInteger(item) && item > 0)
    : events.map((ev) => ev.id)

  return {
    voterId: (record.voterId as number | string | undefined) ?? voterId,
    eventVisitCount:
      toOptionalNumber(record.event_visit_count ?? record.eventVisitCount) ?? events.length,
    visitedEventIds,
    events,
  }
}

export function voterVisitedEventsQueryOptions(id: string | number, enabled = true) {
  const voterId = String(id ?? '').trim()
  return queryOptions<VoterVisitedEventsResponse, FieldExecutiveVotersError>({
    queryKey: ['field-executive-voter-events', voterId] as const,
    enabled: Boolean(voterId) && enabled,
    queryFn: ({ signal }) => fetchVoterVisitedEvents(voterId, signal),
    staleTime: 0,
    refetchOnMount: 'always',
    retry: (failureCount, error) =>
      !(
        error instanceof FieldExecutiveVotersError &&
        (error.status === 400 ||
          error.status === 401 ||
          error.status === 403 ||
          error.status === 404)
      ) && failureCount < 1,
  })
}

export interface PrOfficeVisitRecord {
  id: number
  voterId: number
  partyCode: string | null
  epicNumber: string
  fullName: string
  mobile: string | null
  gender: string | null
  age: number | null
  wardNo: number | null
  wardName: string | null
  familyCode: string | null
  headName: string | null
  addressLine: string | null
  reason: string | null
  totalPrVisitCount: number
  prVisitReasons: string[]
  executiveId: number | null
  executiveName: string | null
  visitedAt: string | null
}

export interface FetchPrOfficeVisitsFilters {
  voterId?: number | string
  search?: string
  date?: string
  startDate?: string
  endDate?: string
  mine?: boolean
}

export interface PrOfficeVisitsPageResponse {
  data: PrOfficeVisitRecord[]
  pagination: ScrollPaginationMeta
}

export interface EventVisitRecord {
  id: number
  eventId: number
  eventName: string
  place: string | null
  location: string | null
  eventDate: string | null
  voterId: number
  partyCode: string | null
  epicNumber: string
  fullName: string
  mobile: string | null
  gender: string | null
  age: number | null
  wardNo: number | null
  wardName: string | null
  familyCode: string | null
  headName: string | null
  addressLine: string | null
  eventVisitCount: number
  visitedEventIds: number[]
  visitedAt: string | null
}

export interface FetchEventVisitsFilters {
  search?: string
  eventId?: number | string
  date?: string
  startDate?: string
  endDate?: string
}

export interface EventVisitsPageResponse {
  data: EventVisitRecord[]
  pagination: ScrollPaginationMeta
}

function normalizePrOfficeVisitRecord(raw: unknown): PrOfficeVisitRecord | null {
  if (!isRecord(raw)) return null
  const id = toOptionalNumber(raw.id)
  const voterId = toOptionalNumber(raw.voterId ?? raw.voter_id)
  if (id === null || voterId === null) return null

  const reasonsRaw = raw.pr_visit_reasons ?? raw.prVisitReasons
  const prVisitReasons = Array.isArray(reasonsRaw)
    ? reasonsRaw
        .map((item) => toOptionalString(item))
        .filter((item): item is string => Boolean(item))
    : []

  return {
    id,
    voterId,
    partyCode: toOptionalString(raw.partyCode ?? raw.party_code),
    epicNumber: toOptionalString(raw.epicNumber ?? raw.epic_number) ?? '',
    fullName: toOptionalString(raw.fullName ?? raw.full_name) ?? '',
    mobile: toOptionalString(raw.mobile),
    gender: toOptionalString(raw.gender),
    age: toOptionalNumber(raw.age),
    wardNo: toOptionalNumber(raw.wardNo ?? raw.ward_no),
    wardName: toOptionalString(raw.wardName ?? raw.ward_name),
    familyCode: toOptionalString(raw.familyCode ?? raw.family_code),
    headName: toOptionalString(raw.headName ?? raw.head_name),
    addressLine: toOptionalString(raw.addressLine ?? raw.address_line),
    reason: toOptionalString(raw.reason),
    totalPrVisitCount:
      toOptionalNumber(raw.total_pr_visit_count ?? raw.totalPrVisitCount) ?? 0,
    prVisitReasons,
    executiveId: toOptionalNumber(raw.executiveId ?? raw.executive_id),
    executiveName: toOptionalString(raw.executiveName ?? raw.executive_name),
    visitedAt: toOptionalString(raw.visitedAt ?? raw.visited_at),
  }
}

function normalizeEventVisitRecord(raw: unknown): EventVisitRecord | null {
  if (!isRecord(raw)) return null
  const id = toOptionalNumber(raw.id)
  const eventId = toOptionalNumber(raw.eventId ?? raw.event_id)
  const voterId = toOptionalNumber(raw.voterId ?? raw.voter_id)
  if (id === null || eventId === null || voterId === null) return null

  const idsRaw = raw.visited_event_ids ?? raw.visitedEventIds
  const visitedEventIds = Array.isArray(idsRaw)
    ? idsRaw
        .map((item) => toOptionalNumber(item))
        .filter((item): item is number => item !== null && Number.isInteger(item) && item > 0)
    : []

  return {
    id,
    eventId,
    eventName: toOptionalString(raw.eventName ?? raw.event_name) ?? '',
    place: toOptionalString(raw.place),
    location: toOptionalString(raw.location),
    eventDate: toOptionalString(raw.eventDate ?? raw.event_date),
    voterId,
    partyCode: toOptionalString(raw.partyCode ?? raw.party_code),
    epicNumber: toOptionalString(raw.epicNumber ?? raw.epic_number) ?? '',
    fullName: toOptionalString(raw.fullName ?? raw.full_name) ?? '',
    mobile: toOptionalString(raw.mobile),
    gender: toOptionalString(raw.gender),
    age: toOptionalNumber(raw.age),
    wardNo: toOptionalNumber(raw.wardNo ?? raw.ward_no),
    wardName: toOptionalString(raw.wardName ?? raw.ward_name),
    familyCode: toOptionalString(raw.familyCode ?? raw.family_code),
    headName: toOptionalString(raw.headName ?? raw.head_name),
    addressLine: toOptionalString(raw.addressLine ?? raw.address_line),
    eventVisitCount:
      toOptionalNumber(raw.event_visit_count ?? raw.eventVisitCount) ?? 0,
    visitedEventIds,
    visitedAt: toOptionalString(raw.visitedAt ?? raw.visited_at),
  }
}

export async function fetchPrOfficeVisitsPage(
  filters: FetchPrOfficeVisitsFilters = {},
  pageParam: ExecutiveVoterPageParam = {
    page: 1,
    offset: 0,
    limit: INITIAL_VOTERS_LIMIT,
  },
  signal?: AbortSignal,
): Promise<PrOfficeVisitsPageResponse> {
  const params = new URLSearchParams()
  params.set('page', String(pageParam.page))
  params.set('offset', String(pageParam.offset))
  params.set('limit', String(pageParam.limit))

  if (
    filters.voterId !== undefined &&
    filters.voterId !== null &&
    String(filters.voterId).trim() !== ''
  ) {
    params.set('voterId', String(filters.voterId).trim())
  }
  if (filters.search?.trim()) params.set('search', filters.search.trim())
  if (filters.date?.trim()) params.set('date', filters.date.trim())
  if (filters.startDate?.trim()) params.set('startDate', filters.startDate.trim())
  if (filters.endDate?.trim()) params.set('endDate', filters.endDate.trim())
  if (filters.mine) params.set('mine', 'true')

  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/pr-office-visits?${params.toString()}`),
      {
        method: 'GET',
        headers: getAuthHeaders(),
        cache: 'no-store',
        signal,
      },
    )
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new FieldExecutiveVotersError(
      'Unable to reach the PR office visits service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveVotersError(
      'The PR office visits service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      clearExecutiveAuthStorage()
    }
    throw new FieldExecutiveVotersError(
      getErrorMessage(responseBody) ??
        `Could not load PR office visits (status ${response.status}).`,
      response.status,
    )
  }

  const record = isRecord(responseBody) ? responseBody : {}
  const rawList = Array.isArray(record.data) ? record.data : []
  const data = rawList
    .map(normalizePrOfficeVisitRecord)
    .filter((item): item is PrOfficeVisitRecord => item !== null)
  const pagination = normalizePagination(
    record.pagination,
    pageParam,
    data.length,
  )

  return { data, pagination }
}

export function prOfficeVisitsInfiniteQueryOptions(
  filters: FetchPrOfficeVisitsFilters = {},
  enabled = true,
) {
  const normalizedFilters: FetchPrOfficeVisitsFilters = {
    voterId:
      filters.voterId !== undefined &&
      filters.voterId !== null &&
      String(filters.voterId).trim() !== ''
        ? String(filters.voterId).trim()
        : undefined,
    search: filters.search?.trim() || '',
    date: filters.date?.trim() || '',
    startDate: filters.startDate?.trim() || '',
    endDate: filters.endDate?.trim() || '',
    mine: Boolean(filters.mine),
  }

  return infiniteQueryOptions({
    queryKey: ['field-executive-pr-office-visits', normalizedFilters] as const,
    enabled,
    initialPageParam: {
      page: 1,
      offset: 0,
      limit: INITIAL_VOTERS_LIMIT,
    } satisfies ExecutiveVoterPageParam,
    queryFn: ({ pageParam, signal }) =>
      fetchPrOfficeVisitsPage(normalizedFilters, pageParam, signal),
    getNextPageParam: (lastPage) => {
      if (
        !lastPage.pagination.hasMore ||
        !lastPage.pagination.hasNextPage ||
        lastPage.data.length === 0
      ) {
        return undefined
      }
      return {
        page: lastPage.pagination.nextPage ?? lastPage.pagination.page + 1,
        offset:
          lastPage.pagination.nextOffset ??
          lastPage.pagination.offset + lastPage.data.length,
        limit: lastPage.pagination.nextLimit ?? SUBSEQUENT_VOTERS_LIMIT,
      } satisfies ExecutiveVoterPageParam
    },
    staleTime: 0,
    refetchOnMount: 'always',
    retry: (failureCount, error) =>
      !(
        error instanceof FieldExecutiveVotersError &&
        (error.status === 401 || error.status === 403)
      ) && failureCount < 1,
  })
}

export async function fetchEventVisitsPage(
  filters: FetchEventVisitsFilters = {},
  pageParam: ExecutiveVoterPageParam = {
    page: 1,
    offset: 0,
    limit: INITIAL_VOTERS_LIMIT,
  },
  signal?: AbortSignal,
): Promise<EventVisitsPageResponse> {
  const params = new URLSearchParams()
  params.set('page', String(pageParam.page))
  params.set('offset', String(pageParam.offset))
  params.set('limit', String(pageParam.limit))

  if (filters.search?.trim()) params.set('search', filters.search.trim())
  if (
    filters.eventId !== undefined &&
    filters.eventId !== null &&
    String(filters.eventId).trim() !== ''
  ) {
    params.set('eventId', String(filters.eventId).trim())
  }
  if (filters.date?.trim()) params.set('date', filters.date.trim())
  if (filters.startDate?.trim()) params.set('startDate', filters.startDate.trim())
  if (filters.endDate?.trim()) params.set('endDate', filters.endDate.trim())

  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/event-visits?${params.toString()}`),
      {
        method: 'GET',
        headers: getAuthHeaders(),
        cache: 'no-store',
        signal,
      },
    )
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new FieldExecutiveVotersError(
      'Unable to reach the event visits service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveVotersError(
      'The event visits service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      clearExecutiveAuthStorage()
    }
    throw new FieldExecutiveVotersError(
      getErrorMessage(responseBody) ??
        `Could not load event visits (status ${response.status}).`,
      response.status,
    )
  }

  const record = isRecord(responseBody) ? responseBody : {}
  const rawList = Array.isArray(record.data) ? record.data : []
  const data = rawList
    .map(normalizeEventVisitRecord)
    .filter((item): item is EventVisitRecord => item !== null)
  const pagination = normalizePagination(
    record.pagination,
    pageParam,
    data.length,
  )

  return { data, pagination }
}

export function eventVisitsInfiniteQueryOptions(
  filters: FetchEventVisitsFilters = {},
  enabled = true,
) {
  const normalizedFilters: FetchEventVisitsFilters = {
    search: filters.search?.trim() || '',
    eventId:
      filters.eventId !== undefined &&
      filters.eventId !== null &&
      String(filters.eventId).trim() !== ''
        ? String(filters.eventId).trim()
        : undefined,
    date: filters.date?.trim() || '',
    startDate: filters.startDate?.trim() || '',
    endDate: filters.endDate?.trim() || '',
  }

  return infiniteQueryOptions({
    queryKey: ['field-executive-event-visits', normalizedFilters] as const,
    enabled,
    initialPageParam: {
      page: 1,
      offset: 0,
      limit: INITIAL_VOTERS_LIMIT,
    } satisfies ExecutiveVoterPageParam,
    queryFn: ({ pageParam, signal }) =>
      fetchEventVisitsPage(normalizedFilters, pageParam, signal),
    getNextPageParam: (lastPage) => {
      if (
        !lastPage.pagination.hasMore ||
        !lastPage.pagination.hasNextPage ||
        lastPage.data.length === 0
      ) {
        return undefined
      }
      return {
        page: lastPage.pagination.nextPage ?? lastPage.pagination.page + 1,
        offset:
          lastPage.pagination.nextOffset ??
          lastPage.pagination.offset + lastPage.data.length,
        limit: lastPage.pagination.nextLimit ?? SUBSEQUENT_VOTERS_LIMIT,
      } satisfies ExecutiveVoterPageParam
    },
    staleTime: 0,
    refetchOnMount: 'always',
    retry: (failureCount, error) =>
      !(
        error instanceof FieldExecutiveVotersError &&
        (error.status === 401 || error.status === 403)
      ) && failureCount < 1,
  })
}

export interface AdvanceSearchVotersFilters {
  name?: string
  middleName?: string
  surname?: string
  voterId?: string
  address?: string
  age?: number | string
  wardNo?: string
  wardName?: string
  page?: number
  limit?: number
}

export interface AdvanceSearchVotersResponse {
  data: ExecutiveVoter[]
  pagination: ScrollPaginationMeta
}

export const ADVANCE_SEARCH_DEFAULT_LIMIT = 20

export async function fetchExecutiveVotersAdvanceSearch(
  filters: AdvanceSearchVotersFilters,
  signal?: AbortSignal,
): Promise<AdvanceSearchVotersResponse> {
  const params = new URLSearchParams()

  if (filters.name?.trim()) params.set('name', filters.name.trim())
  if (filters.middleName?.trim()) params.set('middleName', filters.middleName.trim())
  if (filters.surname?.trim()) params.set('surname', filters.surname.trim())
  if (filters.voterId?.trim()) params.set('voterId', filters.voterId.trim())
  if (filters.address?.trim()) params.set('address', filters.address.trim())

  if (filters.age !== undefined && filters.age !== null && String(filters.age).trim() !== '') {
    const parsedAge = Number(filters.age)
    if (Number.isInteger(parsedAge) && parsedAge > 0) {
      params.set('age', String(parsedAge))
    }
  }

  if (filters.wardNo?.trim()) params.set('wardNo', filters.wardNo.trim())
  if (filters.wardName?.trim()) params.set('wardName', filters.wardName.trim())

  const page = filters.page && filters.page > 0 ? filters.page : 1
  const limit =
    filters.limit && filters.limit > 0 ? filters.limit : ADVANCE_SEARCH_DEFAULT_LIMIT
  params.set('page', String(page))
  params.set('limit', String(limit))

  const headers: HeadersInit = {
    Accept: 'application/json',
    'x-lang': getStoredLanguage(),
  }
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(fieldExecutiveTokenStorageKey)
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/voters/advance-search?${params.toString()}`),
      {
        headers,
        cache: 'no-store',
        signal,
      },
    )
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new FieldExecutiveVotersError(
      'Unable to reach the advance voter search service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveVotersError(
      'The advance voter search service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      clearExecutiveAuthStorage()
    }
    throw new FieldExecutiveVotersError(
      getErrorMessage(responseBody) ??
        `Could not search voters (status ${response.status}).`,
      response.status,
    )
  }

  const rawList = Array.isArray(responseBody)
    ? responseBody
    : isRecord(responseBody) && Array.isArray(responseBody.data)
      ? responseBody.data
      : null

  if (!rawList) {
    throw new FieldExecutiveVotersError(
      'The advance voter search service returned an invalid response.',
      502,
    )
  }

  const voters = rawList
    .map(normalizeVoter)
    .filter((item): item is ExecutiveVoter => item !== null)

  const pagination = normalizePagination(
    isRecord(responseBody) ? responseBody.pagination : undefined,
    { page, offset: (page - 1) * limit, limit },
    voters.length,
  )

  return {
    data: voters,
    pagination,
  }
}
