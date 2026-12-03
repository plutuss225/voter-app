import { queryOptions } from '@tanstack/react-query'
import { getAuthHeaders, getBackendUrl } from '@/lib/api-client'

export const fieldExecutiveTokenStorageKey = 'field-executive-token'

export interface AssignedParty {
  id?: number | string | null
  partyCode?: string | null
  name?: string | null
  shortName?: string | null
  symbol?: string | null
  city?: string | null
  state?: string | null
  isActive?: boolean | null
  wardCount?: number | null
  familyCount?: number | null
  voterCount?: number | null
  votedCount?: number | null
  createdAt?: string | null
}

export interface AssignedWard {
  id?: number | string | null
  partyId?: number | string | null
  partyCode?: string | null
  partyName?: string | null
  wardNo?: number | string | null
  wardName?: string | null
  pollingBooth?: string | null
  constituency?: string | null
  city?: string | null
  state?: string | null
  pincode?: number | string | null
  familyCount?: number | null
  voterCount?: number | null
  votedCount?: number | null
}

export interface FieldExecutivePartyAssignment {
  party: AssignedParty | null
  wards: AssignedWard[]
}

export class FieldExecutivePartyError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'FieldExecutivePartyError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toOptionalNumber(value: unknown): number | null | undefined {
  if (value === undefined || value === null) return value
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function normalizeParty(value: unknown): AssignedParty | null {
  if (!isRecord(value)) return null

  return {
    ...(value as AssignedParty),
    wardCount: toOptionalNumber(value.wardCount),
    familyCount: toOptionalNumber(value.familyCount),
    voterCount: toOptionalNumber(value.voterCount),
    votedCount: toOptionalNumber(value.votedCount),
  }
}

function normalizeWard(value: unknown): AssignedWard | null {
  if (!isRecord(value)) return null

  return {
    ...(value as AssignedWard),
    familyCount: toOptionalNumber(value.familyCount),
    voterCount: toOptionalNumber(value.voterCount),
    votedCount: toOptionalNumber(value.votedCount),
  }
}

function getErrorMessage(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value

  if (isRecord(value) && typeof value.message === 'string' && value.message.trim()) {
    return value.message
  }

  return null
}

export async function fetchFieldExecutiveParty(): Promise<FieldExecutivePartyAssignment> {
  let response: Response
  try {
    response = await fetch(getBackendUrl('/field-executives/my-party'), {
      headers: getAuthHeaders(),
      cache: 'no-store',
    })
  } catch {
    throw new FieldExecutivePartyError(
      'Unable to reach the assigned party service.',
      502,
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutivePartyError(
      'The assigned party service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      window.localStorage.removeItem(fieldExecutiveTokenStorageKey)
    }

    throw new FieldExecutivePartyError(
      getErrorMessage(responseBody) ??
        `Could not load assigned party and wards (status ${response.status}).`,
      response.status,
    )
  }

  const payload =
    isRecord(responseBody) && isRecord(responseBody.data)
      ? responseBody.data
      : responseBody

  if (!isRecord(payload)) {
    throw new FieldExecutivePartyError(
      'The assigned party service returned an invalid response.',
      502,
    )
  }

  const rawParty = payload.party
  if (rawParty !== undefined && rawParty !== null && !isRecord(rawParty)) {
    throw new FieldExecutivePartyError(
      'The assigned party service returned an invalid response.',
      502,
    )
  }

  const rawWards = payload.wards
  if (rawWards !== undefined && rawWards !== null && !Array.isArray(rawWards)) {
    throw new FieldExecutivePartyError(
      'The assigned party service returned an invalid response.',
      502,
    )
  }

  const wards = (rawWards ?? [])
    .map(normalizeWard)
    .filter((ward): ward is AssignedWard => ward !== null)

  return {
    party: rawParty ? normalizeParty(rawParty) : null,
    wards,
  }
}

export const fieldExecutivePartyQueryOptions = queryOptions<
  FieldExecutivePartyAssignment,
  FieldExecutivePartyError
>({
  queryKey: ['field-executive-party'],
  queryFn: fetchFieldExecutiveParty,
  staleTime: 0,
  refetchOnMount: 'always',
  retry: (failureCount, error) =>
    !(error instanceof FieldExecutivePartyError && error.status === 401) &&
    failureCount < 1,
})