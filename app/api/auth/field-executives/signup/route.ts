import { NextResponse } from 'next/server'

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

export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ message: 'Invalid signup request.' }, { status: 400 })
  }

  if (!isRecord(payload)) {
    return NextResponse.json({ message: 'Invalid signup payload.' }, { status: 400 })
  }

  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '')
  if (!apiBaseUrl) {
    return NextResponse.json({ message: 'API base URL is not configured.' }, { status: 500 })
  }

  let upstreamResponse: Response
  try {
    upstreamResponse = await fetch(`${apiBaseUrl}/field-executives/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    })
  } catch {
    return NextResponse.json(
      { message: 'Unable to reach the signup service.' },
      { status: 502 },
    )
  }

  const responseText = await upstreamResponse.text()
  let responseBody: unknown = responseText
  if (responseText && upstreamResponse.headers.get('content-type')?.includes('json')) {
    try {
      responseBody = JSON.parse(responseText)
    } catch {
      responseBody = responseText
    }
  }

  if (!upstreamResponse.ok) {
    return NextResponse.json(
      {
        message:
          getErrorMessage(responseBody) ??
          `Signup failed with status ${upstreamResponse.status}.`,
      },
      { status: upstreamResponse.status },
    )
  }

  return NextResponse.json(isRecord(responseBody) ? responseBody : { ok: true }, {
    status: upstreamResponse.status,
  })
}
