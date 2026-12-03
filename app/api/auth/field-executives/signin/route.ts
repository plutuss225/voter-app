import { NextResponse } from 'next/server'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function getErrorMessage(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) {
    return value
  }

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

function getStatusMessage(status: number): string {
  if (status === 400) return 'The sign-in request is invalid.'
  if (status === 401) return 'Invalid phone/email or password.'
  if (status === 403) return 'This field executive account is disabled.'
  return `Sign-in failed with status ${status}.`
}

export async function POST(request: Request) {
  let credentials: unknown
  try {
    credentials = await request.json()
  } catch {
    return NextResponse.json({ message: 'Invalid sign-in request.' }, { status: 400 })
  }

  if (
    !isRecord(credentials) ||
    typeof credentials.password !== 'string' ||
    !credentials.password ||
    !['identifier', 'email', 'phone'].some(
      (key) => typeof credentials[key] === 'string' && credentials[key],
    )
  ) {
    return NextResponse.json(
      { message: 'Enter a phone number or email and password.' },
      { status: 400 },
    )
  }

  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '')
  if (!apiBaseUrl) {
    return NextResponse.json({ message: 'API base URL is not configured.' }, { status: 500 })
  }

  let upstreamResponse: Response
  try {
    upstreamResponse = await fetch(`${apiBaseUrl}/field-executives/signin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
      cache: 'no-store',
    })
  } catch {
    return NextResponse.json(
      { message: 'Unable to reach the sign-in service.' },
      { status: 502 },
    )
  }

  const responseText = await upstreamResponse.text()
  if (!upstreamResponse.ok) {
    let responseBody: unknown = responseText
    if (responseText && upstreamResponse.headers.get('content-type')?.includes('json')) {
      try {
        responseBody = JSON.parse(responseText)
      } catch {
        responseBody = responseText
      }
    }

    return NextResponse.json(
      {
        message:
          getErrorMessage(responseBody) ?? getStatusMessage(upstreamResponse.status),
      },
      { status: upstreamResponse.status },
    )
  }

  let responseBody: unknown
  try {
    responseBody = JSON.parse(responseText)
  } catch {
    return NextResponse.json(
      { message: 'The sign-in service returned an invalid response.' },
      { status: 502 },
    )
  }

  if (!isRecord(responseBody)) {
    return NextResponse.json(
      { message: 'The sign-in service returned an invalid response.' },
      { status: 502 },
    )
  }

  const { token, ...clientResponseBody } = responseBody
  const clientResponse = NextResponse.json(
    typeof token === 'string' && token
      ? { ...clientResponseBody, token }
      : clientResponseBody,
    {
      status: upstreamResponse.status,
    },
  )

  if (typeof token === 'string' && token) {
    clientResponse.cookies.set('field-executive-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    })
  }

  return clientResponse
}
