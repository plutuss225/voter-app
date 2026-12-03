import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { POST as signinPOST } from '../app/api/auth/field-executives/signin/route'
import { POST as signupPOST } from '../app/api/auth/field-executives/signup/route'

const originalFetch = globalThis.fetch
const originalApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL

afterEach(() => {
  globalThis.fetch = originalFetch
  if (originalApiBaseUrl === undefined) {
    delete process.env.NEXT_PUBLIC_API_BASE_URL
  } else {
    process.env.NEXT_PUBLIC_API_BASE_URL = originalApiBaseUrl
  }
})

describe('POST /api/auth/field-executives/signin', () => {
  it('returns 400 when request body is invalid JSON', async () => {
    const req = new Request('http://localhost/api/auth/field-executives/signin', {
      method: 'POST',
      body: 'not-json',
    })
    const res = await signinPOST(req)
    assert.equal(res.status, 400)
    const data = (await res.json()) as { message: string }
    assert.equal(data.message, 'Invalid sign-in request.')
  })

  it('returns 400 when identifier or password is missing', async () => {
    const req = new Request('http://localhost/api/auth/field-executives/signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '9876543210' }),
    })
    const res = await signinPOST(req)
    assert.equal(res.status, 400)
    const data = (await res.json()) as { message: string }
    assert.equal(data.message, 'Enter a phone number or email and password.')
  })

  it('returns 500 when NEXT_PUBLIC_API_BASE_URL is not configured', async () => {
    delete process.env.NEXT_PUBLIC_API_BASE_URL
    const req = new Request('http://localhost/api/auth/field-executives/signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '9876543210', password: 'secret' }),
    })
    const res = await signinPOST(req)
    assert.equal(res.status, 500)
    const data = (await res.json()) as { message: string }
    assert.equal(data.message, 'API base URL is not configured.')
  })

  it('returns 502 when upstream fetch fails', async () => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://backend.local/api/'
    globalThis.fetch = async () => {
      throw new Error('ECONNREFUSED')
    }

    const req = new Request('http://localhost/api/auth/field-executives/signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '9876543210', password: 'secret' }),
    })
    const res = await signinPOST(req)
    assert.equal(res.status, 502)
    const data = (await res.json()) as { message: string }
    assert.equal(data.message, 'Unable to reach the sign-in service.')
  })

  it('proxies signin to upstream /field-executives/signin and sets auth cookie on success', async () => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://backend.local/api/'
    let calledUrl = ''
    globalThis.fetch = async (input) => {
      calledUrl = String(input)
      return new Response(
        JSON.stringify({ token: 'jwt-token-123', fieldExecutive: { name: 'Asha' } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }

    const req = new Request('http://localhost/api/auth/field-executives/signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '9876543210', password: 'secret' }),
    })
    const res = await signinPOST(req)
    assert.equal(calledUrl, 'http://backend.local/api/field-executives/signin')
    assert.equal(res.status, 200)
    const data = (await res.json()) as { token: string; fieldExecutive: { name: string } }
    assert.equal(data.token, 'jwt-token-123')
    assert.equal(data.fieldExecutive.name, 'Asha')
    const setCookie = res.headers.get('set-cookie') ?? ''
    assert.match(setCookie, /field-executive-token=jwt-token-123/)
    assert.match(setCookie, /HttpOnly/i)
  })
})

describe('POST /api/auth/field-executives/signup', () => {
  it('forwards upstream error status and message', async () => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://backend.local/api'
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: 'Phone already registered' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      })

    const req = new Request('http://localhost/api/auth/field-executives/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Asha', phone: '9876543210', password: 'secret' }),
    })
    const res = await signupPOST(req)
    assert.equal(res.status, 409)
    const data = (await res.json()) as { message: string }
    assert.equal(data.message, 'Phone already registered')
  })
})
