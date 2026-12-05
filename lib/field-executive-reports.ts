import { queryOptions } from '@tanstack/react-query'
import { getBackendUrl, getStoredLanguage } from '@/lib/api-client'
import {
  fetchExecutiveVotersPage,
  FieldExecutiveVotersError,
  INITIAL_VOTERS_LIMIT,
  SUBSEQUENT_VOTERS_LIMIT,
  type ExecutiveVoter,
  type ExecutiveVoterPageParam,
} from '@/lib/field-executive-voters'
import { fieldExecutiveTokenStorageKey } from '@/lib/field-executive-party'
import { statusColors } from '@/lib/voter-status'

export interface ExecutiveWardReportStats {
  wardId: number | string
  wardNo: string
  wardName: string
  totalVoters: number
  visitedVoters: number
  pendingVoters: number
}

export interface ExecutiveReportStats {
  partyCode: string | null
  totalVoters: number
  visitedVoters: number
  pendingVoters: number
  byWard: ExecutiveWardReportStats[]
}

export interface ExecutiveReportStatsFilters {
  wardName?: string
  wardNo?: string
}

export class FieldExecutiveReportError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'FieldExecutiveReportError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : fallback
  }
  return fallback
}

function toOptionalString(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return null
}

function getErrorMessage(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value
  if (isRecord(value)) {
    if (typeof value.message === 'string' && value.message.trim()) return value.message
    if (typeof value.error === 'string' && value.error.trim()) return value.error
  }
  return null
}

function normalizeWardStats(raw: unknown): ExecutiveWardReportStats | null {
  if (!isRecord(raw)) return null

  const wardNo = toOptionalString(raw.wardNo) ?? ''
  const wardName =
    toOptionalString(raw.wardName) ?? (wardNo ? `Ward ${wardNo}` : 'Unknown Ward')
  const wardId =
    raw.wardId !== undefined && raw.wardId !== null
      ? (raw.wardId as number | string)
      : wardNo || wardName

  return {
    wardId,
    wardNo,
    wardName,
    totalVoters: toNumber(raw.totalVoters),
    visitedVoters: toNumber(raw.visitedVoters),
    pendingVoters: toNumber(raw.pendingVoters),
  }
}

export async function fetchExecutiveReportStats(
  filters: ExecutiveReportStatsFilters = {},
): Promise<ExecutiveReportStats> {
  const params = new URLSearchParams()
  if (filters.wardName?.trim()) {
    params.set('wardName', filters.wardName.trim())
  }
  if (filters.wardNo?.trim()) {
    params.set('wardNo', filters.wardNo.trim())
  }

  const headers: HeadersInit = {
    Accept: 'application/json',
  }
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(fieldExecutiveTokenStorageKey)
    if (token) {
      headers.Authorization = `Bearer ${token}`
      headers['x-lang'] = getStoredLanguage()
    }
  }

  const queryString = params.toString()
  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/reports/stats${queryString ? `?${queryString}` : ''}`),
      {
        headers,
        cache: 'no-store',
      },
    )
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new FieldExecutiveReportError(
      'Unable to reach the report statistics service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveReportError(
      'The report statistics service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      window.localStorage.removeItem(fieldExecutiveTokenStorageKey)
    }
    throw new FieldExecutiveReportError(
      getErrorMessage(responseBody) ??
        `Could not load report statistics (status ${response.status}).`,
      response.status,
    )
  }

  const payload =
    isRecord(responseBody) && isRecord(responseBody.data)
      ? responseBody.data
      : responseBody

  if (!isRecord(payload)) {
    throw new FieldExecutiveReportError(
      'The report statistics service returned an invalid response.',
      502,
    )
  }

  const byWard = Array.isArray(payload.byWard)
    ? payload.byWard
        .map(normalizeWardStats)
        .filter((item): item is ExecutiveWardReportStats => item !== null)
    : []

  return {
    partyCode: toOptionalString(payload.partyCode),
    totalVoters: toNumber(payload.totalVoters),
    visitedVoters: toNumber(payload.visitedVoters),
    pendingVoters: toNumber(payload.pendingVoters),
    byWard,
  }
}

export function fieldExecutiveReportStatsQueryOptions(
  filters: ExecutiveReportStatsFilters = {},
) {
  const normalizedFilters: ExecutiveReportStatsFilters = {
    wardName: filters.wardName?.trim() || '',
    wardNo: filters.wardNo?.trim() || '',
  }

  return queryOptions<ExecutiveReportStats, FieldExecutiveReportError>({
    queryKey: ['field-executive-report-stats', normalizedFilters] as const,
    queryFn: () => fetchExecutiveReportStats(normalizedFilters),
    staleTime: 30_000,
    retry: (failureCount, error) =>
      !(error instanceof FieldExecutiveReportError && error.status === 401) &&
      failureCount < 1,
  })
}

export interface ExecutiveAreaProgress {
  name: string
  percentage: number
  visitedCount: number
  totalCount: number
}

function normalizeAreaProgress(raw: unknown): ExecutiveAreaProgress | null {
  if (!isRecord(raw)) return null
  const name = toOptionalString(raw.name)
  if (!name) return null

  return {
    name,
    percentage: toNumber(raw.percentage),
    visitedCount: toNumber(raw.visitedCount),
    totalCount: toNumber(raw.totalCount),
  }
}

export async function fetchExecutiveVisitsTrend(
  filters: ExecutiveReportStatsFilters = {},
): Promise<ExecutiveAreaProgress[]> {
  const params = new URLSearchParams()
  if (filters.wardName?.trim()) {
    params.set('wardName', filters.wardName.trim())
  }
  if (filters.wardNo?.trim()) {
    params.set('wardNo', filters.wardNo.trim())
  }

  const headers: HeadersInit = {
    Accept: 'application/json',
  }
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(fieldExecutiveTokenStorageKey)
    if (token) {
      headers.Authorization = `Bearer ${token}`
      headers['x-lang'] = getStoredLanguage()
    }
  }

  const queryString = params.toString()
  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/reports/visits-trend${queryString ? `?${queryString}` : ''}`),
      {
        headers,
        cache: 'no-store',
      },
    )
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new FieldExecutiveReportError(
      'Unable to reach the area visit progress service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveReportError(
      'The area visit progress service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      window.localStorage.removeItem(fieldExecutiveTokenStorageKey)
    }
    throw new FieldExecutiveReportError(
      getErrorMessage(responseBody) ??
        `Could not load area visit progress (status ${response.status}).`,
      response.status,
    )
  }

  const rawList = Array.isArray(responseBody)
    ? responseBody
    : isRecord(responseBody) && Array.isArray(responseBody.data)
      ? responseBody.data
      : null

  if (!rawList) {
    throw new FieldExecutiveReportError(
      'The area visit progress service returned an invalid response.',
      502,
    )
  }

  return rawList
    .map(normalizeAreaProgress)
    .filter((item): item is ExecutiveAreaProgress => item !== null)
}

export function fieldExecutiveVisitsTrendQueryOptions(
  filters: ExecutiveReportStatsFilters = {},
) {
  const normalizedFilters: ExecutiveReportStatsFilters = {
    wardName: filters.wardName?.trim() || '',
    wardNo: filters.wardNo?.trim() || '',
  }

  return queryOptions<ExecutiveAreaProgress[], FieldExecutiveReportError>({
    queryKey: ['field-executive-visits-trend', normalizedFilters] as const,
    queryFn: () => fetchExecutiveVisitsTrend(normalizedFilters),
    staleTime: 30_000,
    retry: (failureCount, error) =>
      !(error instanceof FieldExecutiveReportError && error.status === 401) &&
      failureCount < 1,
  })
}

export interface ExecutiveWardProgress extends ExecutiveWardReportStats {
  percentage: number
}

function normalizeWardProgress(raw: unknown): ExecutiveWardProgress | null {
  const base = normalizeWardStats(raw)
  if (!base || !isRecord(raw)) return null

  return {
    ...base,
    percentage: toNumber(raw.percentage),
  }
}

export async function fetchExecutiveWardProgress(
  filters: ExecutiveReportStatsFilters = {},
): Promise<ExecutiveWardProgress[]> {
  const params = new URLSearchParams()
  if (filters.wardName?.trim()) {
    params.set('wardName', filters.wardName.trim())
  }
  if (filters.wardNo?.trim()) {
    params.set('wardNo', filters.wardNo.trim())
  }

  const headers: HeadersInit = {
    Accept: 'application/json',
  }
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(fieldExecutiveTokenStorageKey)
    if (token) {
      headers.Authorization = `Bearer ${token}`
      headers['x-lang'] = getStoredLanguage()
    }
  }

  const queryString = params.toString()
  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/reports/ward-progress${queryString ? `?${queryString}` : ''}`),
      {
        headers,
        cache: 'no-store',
      },
    )
  } catch {
    throw new FieldExecutiveReportError(
      'Unable to reach the ward progress service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveReportError(
      'The ward progress service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      window.localStorage.removeItem(fieldExecutiveTokenStorageKey)
    }
    throw new FieldExecutiveReportError(
      getErrorMessage(responseBody) ??
        `Could not load ward progress (status ${response.status}).`,
      response.status,
    )
  }

  const rawList = Array.isArray(responseBody)
    ? responseBody
    : isRecord(responseBody) && Array.isArray(responseBody.data)
      ? responseBody.data
      : null

  if (!rawList) {
    throw new FieldExecutiveReportError(
      'The ward progress service returned an invalid response.',
      502,
    )
  }

  return rawList
    .map(normalizeWardProgress)
    .filter((item): item is ExecutiveWardProgress => item !== null)
}

export function fieldExecutiveWardProgressQueryOptions(
  filters: ExecutiveReportStatsFilters = {},
) {
  const normalizedFilters: ExecutiveReportStatsFilters = {
    wardName: filters.wardName?.trim() || '',
    wardNo: filters.wardNo?.trim() || '',
  }

  return queryOptions<ExecutiveWardProgress[], FieldExecutiveReportError>({
    queryKey: ['field-executive-ward-progress', normalizedFilters] as const,
    queryFn: () => fetchExecutiveWardProgress(normalizedFilters),
    staleTime: 30_000,
    retry: (failureCount, error) =>
      !(error instanceof FieldExecutiveReportError && error.status === 401) &&
      failureCount < 1,
  })
}

export type VoterStatusCategory = 'green' | 'yellow' | 'red'

export interface ExecutiveWardStatusCount {
  ward: string
  green: number
  yellow: number
  red: number
}

export interface ExecutiveChartSegment {
  key: VoterStatusCategory
  label: string
  color: string
}

export interface ExecutiveVoterCounts {
  totalVotersCount: number
  visitedVotersCount: number
  supportsPercent: number
  wardStatusCounts: ExecutiveWardStatusCount[]
  chartSegments: ExecutiveChartSegment[]
}

export interface ExecutiveWardVoterStatusCounts {
  totalVoters: number
  classifiedVoters: number
  unclassifiedVoters: number
  colorCounts: Record<string, number>
}

const DEFAULT_CHART_SEGMENTS: ExecutiveChartSegment[] = [
  { key: 'green', label: 'Green', color: '#16a34a' },
  { key: 'yellow', label: 'Yellow', color: '#eab308' },
  { key: 'red', label: 'Red', color: '#ef4444' },
]

function normalizeWardStatusCount(raw: unknown): ExecutiveWardStatusCount | null {
  if (!isRecord(raw)) return null
  const ward =
    toOptionalString(raw.ward) ??
    toOptionalString(raw.wardName) ??
    (toOptionalString(raw.wardNo) ? `Ward ${toOptionalString(raw.wardNo)}` : null)
  if (!ward) return null

  return {
    ward,
    green: toNumber(raw.green),
    yellow: toNumber(raw.yellow),
    red: toNumber(raw.red),
  }
}

function normalizeChartSegment(raw: unknown): ExecutiveChartSegment | null {
  if (!isRecord(raw)) return null
  const key = toOptionalString(raw.key)
  if (key !== 'green' && key !== 'yellow' && key !== 'red') return null

  return {
    key,
    label: toOptionalString(raw.label) ?? key,
    color:
      toOptionalString(raw.color) ??
      DEFAULT_CHART_SEGMENTS.find((s) => s.key === key)?.color ??
      '#16a34a',
  }
}

export async function fetchExecutiveVoterCounts(
  filters: ExecutiveReportStatsFilters = {},
): Promise<ExecutiveVoterCounts> {
  const params = new URLSearchParams()
  if (filters.wardName?.trim()) {
    params.set('wardName', filters.wardName.trim())
  }
  if (filters.wardNo?.trim()) {
    params.set('wardNo', filters.wardNo.trim())
  }

  const headers: HeadersInit = {
    Accept: 'application/json',
  }
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(fieldExecutiveTokenStorageKey)
    if (token) {
      headers.Authorization = `Bearer ${token}`
      headers['x-lang'] = getStoredLanguage()
    }
  }

  const queryString = params.toString()
  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/reports/voter-counts${queryString ? `?${queryString}` : ''}`),
      {
        headers,
        cache: 'no-store',
      },
    )
  } catch {
    throw new FieldExecutiveReportError(
      'Unable to reach the voter counts service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveReportError(
      'The voter counts service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      window.localStorage.removeItem(fieldExecutiveTokenStorageKey)
    }
    throw new FieldExecutiveReportError(
      getErrorMessage(responseBody) ??
        `Could not load voter counts (status ${response.status}).`,
      response.status,
    )
  }

  const payload =
    isRecord(responseBody) && isRecord(responseBody.data)
      ? responseBody.data
      : responseBody

  if (!isRecord(payload)) {
    throw new FieldExecutiveReportError(
      'The voter counts service returned an invalid response.',
      502,
    )
  }

  const wardStatusCounts = Array.isArray(payload.wardStatusCounts)
    ? payload.wardStatusCounts
        .map(normalizeWardStatusCount)
        .filter((item): item is ExecutiveWardStatusCount => item !== null)
    : []

  const parsedSegments = Array.isArray(payload.chartSegments)
    ? payload.chartSegments
        .map(normalizeChartSegment)
        .filter((item): item is ExecutiveChartSegment => item !== null)
    : []

  return {
    totalVotersCount: toNumber(payload.totalVotersCount),
    visitedVotersCount: toNumber(payload.visitedVotersCount),
    supportsPercent: toNumber(payload.supportsPercent),
    wardStatusCounts,
    chartSegments: parsedSegments.length > 0 ? parsedSegments : DEFAULT_CHART_SEGMENTS,
  }
}

export function fieldExecutiveVoterCountsQueryOptions(
  filters: ExecutiveReportStatsFilters = {},
) {
  const normalizedFilters: ExecutiveReportStatsFilters = {
    wardName: filters.wardName?.trim() || '',
    wardNo: filters.wardNo?.trim() || '',
  }

  return queryOptions<ExecutiveVoterCounts, FieldExecutiveReportError>({
    queryKey: ['field-executive-voter-counts', normalizedFilters] as const,
    queryFn: () => fetchExecutiveVoterCounts(normalizedFilters),
    staleTime: 30_000,
    retry: (failureCount, error) =>
      !(error instanceof FieldExecutiveReportError && error.status === 401) &&
      failureCount < 1,
  })
}

function resolveVoterStatusColorId(voter: ExecutiveVoter): string | null {
  const normalize = (value: string | null | undefined) => {
    const normalized = value?.trim().toLowerCase()
    return normalized === 'chocolate' ? 'chocolaty' : normalized
  }
  const findColor = (value: string | null | undefined) =>
    statusColors.find((color) => color.id === normalize(value))?.id ?? null

  const colorCode = findColor(voter.colorCode)
  if (colorCode) return colorCode

  const statusColor = findColor(voter.status)
  if (statusColor) return statusColor

  if (typeof window !== 'undefined') {
    const savedColor = findColor(
      window.localStorage.getItem(`voter_status_${voter.id}`),
    )
    if (savedColor) return savedColor
  }

  switch (normalize(voter.status)) {
    case 'loyal':
      return 'green'
    case 'opponent':
    case 'opposition':
    case 'opposition voter':
      return 'red'
    case 'doubted':
    case 'neutral':
      return 'yellow'
    case 'other':
      return 'white'
    default:
      return null
  }
}

export async function fetchExecutiveWardVoterStatusCounts(
  filters: ExecutiveReportStatsFilters,
  signal?: AbortSignal,
): Promise<ExecutiveWardVoterStatusCounts> {
  const colorCounts = Object.fromEntries(statusColors.map((color) => [color.id, 0]))
  let totalVoters = 0
  let classifiedVoters = 0
  let pageParam: ExecutiveVoterPageParam = {
    page: 1,
    offset: 0,
    limit: INITIAL_VOTERS_LIMIT,
  }

  while (true) {
    const page = await fetchExecutiveVotersPage(filters, pageParam, signal)
    totalVoters += page.data.length

    for (const voter of page.data) {
      const colorId = resolveVoterStatusColorId(voter)
      if (!colorId) continue
      colorCounts[colorId] += 1
      classifiedVoters += 1
    }

    if (!page.pagination.hasMore) break

    const nextOffset =
      page.pagination.nextOffset ?? page.pagination.offset + page.data.length
    const nextPage = page.pagination.nextPage ?? page.pagination.page + 1
    const nextLimit = page.pagination.nextLimit ?? SUBSEQUENT_VOTERS_LIMIT
    if (
      page.data.length === 0 ||
      nextOffset <= pageParam.offset ||
      nextPage <= pageParam.page ||
      nextLimit <= 0
    ) {
      throw new FieldExecutiveVotersError(
        'The voter records service returned invalid pagination.',
        502,
      )
    }

    pageParam = {
      page: nextPage,
      offset: nextOffset,
      limit: nextLimit,
    }
  }

  return {
    totalVoters,
    classifiedVoters,
    unclassifiedVoters: totalVoters - classifiedVoters,
    colorCounts,
  }
}

export function executiveWardVoterStatusCountsQueryOptions(
  filters: ExecutiveReportStatsFilters,
) {
  const normalizedFilters: ExecutiveReportStatsFilters = {
    wardName: filters.wardName?.trim() || '',
    wardNo: filters.wardNo?.trim() || '',
  }

  return queryOptions<ExecutiveWardVoterStatusCounts, Error>({
    queryKey: ['field-executive-ward-voter-status-counts', normalizedFilters] as const,
    queryFn: ({ signal }) =>
      fetchExecutiveWardVoterStatusCounts(normalizedFilters, signal),
    enabled: Boolean(normalizedFilters.wardName || normalizedFilters.wardNo),
    staleTime: 30_000,
    retry: (failureCount, error) =>
      !(error instanceof FieldExecutiveVotersError && error.status === 401) &&
      failureCount < 1,
  })
}
