import { queryOptions } from '@tanstack/react-query'
import {
  clearExecutiveAuthStorage,
  getAuthHeaders,
  getBackendUrl,
  setStoredUserRole,
} from '@/lib/api-client'

export interface FieldExecutiveProfile {
  id?: number
  partyId?: number
  partyCode?: string
  partyName?: string
  name?: string
  phone?: string
  email?: string
  role?: string
  executiveType?: string
  isActive?: boolean
  lastLoginAt?: string | null
  createdAt?: string
}

export class FieldExecutiveProfileError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'FieldExecutiveProfileError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFieldExecutiveProfile(value: unknown): value is FieldExecutiveProfile {
  if (!isRecord(value)) return false

  return (
    (value.id === undefined || typeof value.id === 'number') &&
    (value.partyId === undefined || typeof value.partyId === 'number') &&
    (value.partyCode === undefined || typeof value.partyCode === 'string') &&
    (value.partyName === undefined || typeof value.partyName === 'string') &&
    (value.name === undefined || typeof value.name === 'string') &&
    (value.phone === undefined || typeof value.phone === 'string') &&
    (value.email === undefined || typeof value.email === 'string') &&
    (value.role === undefined || typeof value.role === 'string') &&
    (value.executiveType === undefined || typeof value.executiveType === 'string') &&
    (value.isActive === undefined || typeof value.isActive === 'boolean') &&
    (value.lastLoginAt === undefined ||
      value.lastLoginAt === null ||
      typeof value.lastLoginAt === 'string') &&
    (value.createdAt === undefined || typeof value.createdAt === 'string')
  )
}

function getErrorMessage(value: unknown): string | null {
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

async function fetchFieldExecutiveProfile(): Promise<FieldExecutiveProfile> {
  const response = await fetch(getBackendUrl('/field-executives/me'), {
    headers: getAuthHeaders(),
    cache: 'no-store',
  })

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new FieldExecutiveProfileError(
      'The profile service returned an invalid response.',
      response.status,
    )
  }

  if (!response.ok) {
    if (response.status === 401) {
      clearExecutiveAuthStorage()
    }
    throw new FieldExecutiveProfileError(
      getErrorMessage(responseBody) ??
        `Could not load your profile (status ${response.status}).`,
      response.status,
    )
  }

  if (!isRecord(responseBody) || !isFieldExecutiveProfile(responseBody.fieldExecutive)) {
    throw new FieldExecutiveProfileError(
      'The profile service returned an invalid response.',
      502,
    )
  }

  if (responseBody.fieldExecutive.role) {
    setStoredUserRole(responseBody.fieldExecutive.role)
  }

  return responseBody.fieldExecutive
}

export const fieldExecutiveProfileQueryOptions = queryOptions<
  FieldExecutiveProfile,
  FieldExecutiveProfileError
>({
  queryKey: ['field-executive-profile'],
  queryFn: fetchFieldExecutiveProfile,
  staleTime: 0,
  refetchOnMount: 'always',
  retry: (failureCount, error) =>
    !(error instanceof FieldExecutiveProfileError && error.status === 401) &&
    failureCount < 1,
})
