import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

const authCookieName = 'field-executive-token'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function getErrorMessage(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) {
    return value
  }

  if (
    isRecord(value) &&
    typeof value.message === 'string' &&
    value.message.trim()
  ) {
    return value.message
  }

  return null
}

export async function GET() {
  const cookieStore = await cookies()
  const token = cookieStore.get(authCookieName)?.value

  if (!token) {
    return NextResponse.json(
      { message: 'Please sign in to view your profile.' },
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

  let upstreamResponse: Response
  try {
    upstreamResponse = await fetch(`${apiBaseUrl}/field-executives/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
  } catch {
    return NextResponse.json(
      { message: 'Unable to reach the profile service.' },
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
          { message: 'The profile service returned an invalid response.' },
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
            : `Could not load your profile (status ${upstreamResponse.status}).`),
      },
      { status: upstreamResponse.status },
    )

    if (upstreamResponse.status === 401) {
      errorResponse.cookies.delete(authCookieName)
    }

    return errorResponse
  }

  if (!isRecord(responseBody) || !isRecord(responseBody.fieldExecutive)) {
    return NextResponse.json(
      { message: 'The profile service returned an invalid response.' },
      { status: 502 },
    )
  }

  return NextResponse.json(responseBody)
}
