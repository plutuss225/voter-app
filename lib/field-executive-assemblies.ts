import { queryOptions } from '@tanstack/react-query'
import {
  clearExecutiveAuthStorage,
  getAuthHeaders,
  getBackendUrl,
} from '@/lib/api-client'

export interface FieldExecutiveAssembly {
  id: number
  partyId: number
  partyCode: string
  assemblyCode: string
  assemblyNo: string | null
  name: string
  city: string | null
  state: string | null
  wardCount: number
  voterCount: number
  createdAt: string | null
}

export class FieldExecutiveAssembliesError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'FieldExecutiveAssembliesError'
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
  if (isRecord(value) && typeof value.message === 'string' && value.message.trim()) {
    return value.message
  }
  return null
}

function normalizeAssembly(value: unknown): FieldExecutiveAssembly | null {
  if (!isRecord(value)) return null

  const name = toOptionalString(value.name)?.trim()
  if (!name) return null

  return {
    id: toNumber(value.id),
    partyId: toNumber(value.partyId),
    partyCode: toOptionalString(value.partyCode) ?? '',
    assemblyCode: toOptionalString(value.assemblyCode) ?? '',
    assemblyNo: toOptionalString(value.assemblyNo),
    name,
    city: toOptionalString(value.city),
    state: toOptionalString(value.state),
    wardCount: toNumber(value.wardCount),
    voterCount: toNumber(value.voterCount),
    createdAt: toOptionalString(value.createdAt),
  }
}

/**
 * Generates a URL slug for linking to `/assembly-constituency/[constituency]`.
 */
export function getAssemblySlug(
  assembly: Pick<FieldExecutiveAssembly, 'id' | 'name' | 'assemblyCode'>,
): string {
  const code = assembly.assemblyCode.trim().toLowerCase()
  const name = assembly.name.trim().toLowerCase()
  if (code === 'maval' || name.includes('maval') || name.includes('mawal')) return 'maval'
  if (code === 'pimpri' || name.includes('pimpri')) return 'pimpri'
  if (code === 'chinchwad' || name.includes('chinchwad')) return 'chinchwad'

  const slug = (code || name).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return slug || String(assembly.id)
}

export async function fetchFieldExecutiveAssemblies(
  search?: string,
): Promise<FieldExecutiveAssembly[]> {
  const params = new URLSearchParams()
  if (search?.trim()) {
    params.set('search', search.trim())
  }
  const queryString = params.toString()

  let response: Response
  try {
    response = await fetch(
      getBackendUrl(`/field-executives/assemblies${queryString ? `?${queryString}` : ''}`),
      {
        headers: getAuthHeaders({ Accept: 'application/json' }),
        cache: 'no-store',
      },
    )
  } catch {
    throw new FieldExecutiveAssembliesError(
      'Unable to reach the assemblies service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveAssembliesError(
      'The assemblies service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401) {
      clearExecutiveAuthStorage()
    }

    throw new FieldExecutiveAssembliesError(
      getErrorMessage(responseBody) ??
        `Could not load assemblies (status ${response.status}).`,
      response.status,
    )
  }

  const rawList =
    isRecord(responseBody) && Array.isArray(responseBody.data)
      ? responseBody.data
      : Array.isArray(responseBody)
        ? responseBody
        : null

  if (!rawList) {
    throw new FieldExecutiveAssembliesError(
      'The assemblies service returned an invalid response.',
      502,
    )
  }

  return rawList
    .map(normalizeAssembly)
    .filter((item): item is FieldExecutiveAssembly => item !== null)
}

export function fieldExecutiveAssembliesQueryOptions(search?: string) {
  const normalizedSearch = search?.trim() || ''

  return queryOptions<FieldExecutiveAssembly[], FieldExecutiveAssembliesError>({
    queryKey: ['field-executive-assemblies', normalizedSearch] as const,
    queryFn: () => fetchFieldExecutiveAssemblies(normalizedSearch || undefined),
    staleTime: 30_000,
    retry: (failureCount, error) =>
      !(error instanceof FieldExecutiveAssembliesError && error.status === 401) &&
      failureCount < 1,
  })
}

export interface AssemblySummary {
  id: number
  partyId: number
  partyCode: string
  assemblyCode: string
  assemblyNo: string | null
  name: string
}

export interface AssemblyWard {
  id: number
  partyId: number
  assemblyId: number
  wardNo: string
  wardName: string
  wardNameMr: string | null
  pollingBooth: string | null
  constituency: string | null
  city: string | null
  state: string | null
  pincode: string | null
  voterCount: number
}

export interface AssemblyWardsResponse {
  assembly: AssemblySummary | null
  data: AssemblyWard[]
}

function normalizeAssemblySummary(value: unknown): AssemblySummary | null {
  if (!isRecord(value)) return null
  const name = toOptionalString(value.name)?.trim()
  if (!name) return null

  return {
    id: toNumber(value.id),
    partyId: toNumber(value.partyId),
    partyCode: toOptionalString(value.partyCode) ?? '',
    assemblyCode: toOptionalString(value.assemblyCode) ?? '',
    assemblyNo: toOptionalString(value.assemblyNo),
    name,
  }
}

function normalizeAssemblyWard(value: unknown): AssemblyWard | null {
  if (!isRecord(value)) return null
  const wardNo = toOptionalString(value.wardNo)?.trim() ?? ''
  const wardName =
    toOptionalString(value.wardName)?.trim() || (wardNo ? `Ward ${wardNo}` : '')
  if (!wardName) return null

  return {
    id: toNumber(value.id),
    partyId: toNumber(value.partyId),
    assemblyId: toNumber(value.assemblyId),
    wardNo,
    wardName,
    wardNameMr: toOptionalString(value.wardNameMr)?.trim() || null,
    pollingBooth: toOptionalString(value.pollingBooth)?.trim() || null,
    constituency: toOptionalString(value.constituency)?.trim() || null,
    city: toOptionalString(value.city)?.trim() || null,
    state: toOptionalString(value.state)?.trim() || null,
    pincode: toOptionalString(value.pincode)?.trim() || null,
    voterCount: toNumber(value.voterCount),
  }
}

export async function fetchFieldExecutiveAssemblyWards(
  assemblyId: number,
  search?: string,
): Promise<AssemblyWardsResponse> {
  const params = new URLSearchParams()
  if (search?.trim()) {
    params.set('search', search.trim())
  }
  const queryString = params.toString()

  let response: Response
  try {
    response = await fetch(
      getBackendUrl(
        `/field-executives/assemblies/${encodeURIComponent(String(assemblyId))}/wards${queryString ? `?${queryString}` : ''}`,
      ),
      {
        headers: getAuthHeaders({ Accept: 'application/json' }),
        cache: 'no-store',
      },
    )
  } catch {
    throw new FieldExecutiveAssembliesError(
      'Unable to reach the assembly wards service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveAssembliesError(
      'The assembly wards service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401) {
      clearExecutiveAuthStorage()
    }

    throw new FieldExecutiveAssembliesError(
      getErrorMessage(responseBody) ??
        `Could not load wards for this assembly (status ${response.status}).`,
      response.status,
    )
  }

  if (!isRecord(responseBody)) {
    throw new FieldExecutiveAssembliesError(
      'The assembly wards service returned an invalid response.',
      502,
    )
  }

  const rawWards = Array.isArray(responseBody.data) ? responseBody.data : null
  if (!rawWards) {
    throw new FieldExecutiveAssembliesError(
      'The assembly wards service returned an invalid response.',
      502,
    )
  }

  return {
    assembly: normalizeAssemblySummary(responseBody.assembly),
    data: rawWards
      .map(normalizeAssemblyWard)
      .filter((item): item is AssemblyWard => item !== null),
  }
}

export function fieldExecutiveAssemblyWardsQueryOptions(
  assemblyId: number | null,
  search?: string,
) {
  const normalizedSearch = search?.trim() || ''

  return queryOptions<AssemblyWardsResponse, FieldExecutiveAssembliesError>({
    queryKey: ['field-executive-assembly-wards', assemblyId, normalizedSearch] as const,
    queryFn: () =>
      fetchFieldExecutiveAssemblyWards(assemblyId as number, normalizedSearch || undefined),
    enabled: typeof assemblyId === 'number' && Number.isInteger(assemblyId) && assemblyId > 0,
    staleTime: 30_000,
    retry: (failureCount, error) =>
      !(error instanceof FieldExecutiveAssembliesError && error.status === 401) &&
      failureCount < 1,
  })
}
