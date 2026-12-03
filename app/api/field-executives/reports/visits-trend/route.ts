import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

const authCookieName = 'field-executive-token'
const forwardedQueryKeys = ['wardName', 'wardNo'] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function getErrorMessage(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value
  if (isRecord(value)) {
    if (typeof value.message === 'string' && value.message.trim()) return value.message
    if (typeof value.error === 'string' && value.error.trim()) return value.error
  }
  return null
}

function getBearerToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization')
  if (!authHeader) return null
  const match = authHeader.match(/^Bearer\s+(.+)$/i)
  return match?.[1]?.trim() || null
}

export async function GET(request: Request) {
  const cookieStore = await cookies()
  const token = cookieStore.get(authCookieName)?.value ?? getBearerToken(request)

  if (!token) {
    return NextResponse.json(
      { message: 'Please sign in to view area visit progress.' },
      { status: 401 },
    )
  }

  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '')
  if (!apiBaseUrl) {
    return NextResponse.json(
      { message: 'API base URL is not configured.' },
      { status: 500 },
    )
  }

  const incomingUrl = new URL(request.url)
  const upstreamParams = new URLSearchParams()

  for (const key of forwardedQueryKeys) {
    const value = incomingUrl.searchParams.get(key)
    if (value !== null && value.trim() !== '') {
      upstreamParams.set(key, value.trim())
    }
  }

  const upstreamUrl = `${apiBaseUrl}/field-executives/reports/visits-trend${
    upstreamParams.toString() ? `?${upstreamParams.toString()}` : ''
  }`

  let upstreamResponse: Response
  try {
    upstreamResponse = await fetch(upstreamUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    })
  } catch {
    return NextResponse.json(
      { message: 'Unable to reach the area visit progress service.' },
      { status: 502 },
    )
  }

  const responseText = await upstreamResponse.text()
  let responseBody: unknown = responseText
  if (responseText && upstreamResponse.headers.get('content-type')?.includes('json')) {
    try {
      responseBody = JSON.parse(responseText)
    } catch {
      if (upstreamResponse.ok) {
        return NextResponse.json(
          { message: 'The area visit progress service returned an invalid response.' },
          { status: 502 },
        )
      }
    }
  }

  if (!upstreamResponse.ok) {
    const errorResponse = NextResponse.json(
      {
        message:
          getErrorMessage(responseBody) ??
          (upstreamResponse.status === 401
            ? 'Your session has expired. Please sign in again.'
            : `Could not load area visit progress (status ${upstreamResponse.status}).`),
      },
      { status: upstreamResponse.status },
    )

    if (upstreamResponse.status === 401) {
      errorResponse.cookies.delete(authCookieName)
    }

    return errorResponse
  }

  if (!Array.isArray(responseBody) && !isRecord(responseBody)) {
    return NextResponse.json(
      { message: 'The area visit progress service returned an invalid response.' },
      { status: 502 },
    )
  }

  return NextResponse.json(responseBody)
}
