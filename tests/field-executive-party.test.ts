import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  fetchFieldExecutiveParty,
  fieldExecutiveTokenStorageKey,
  FieldExecutivePartyError,
} from '../lib/field-executive-party'

const originalFetch = globalThis.fetch
const originalWindow = (globalThis as { window?: unknown }).window

afterEach(() => {
  globalThis.fetch = originalFetch
  if (originalWindow === undefined) {
    delete (globalThis as { window?: unknown }).window
  } else {
    ;(globalThis as { window?: unknown }).window = originalWindow
  }
})

describe('fetchFieldExecutiveParty', () => {
  it('sends Authorization Bearer token from localStorage to /field-executives/my-party', async () => {
    const store = new Map<string, string>([[fieldExecutiveTokenStorageKey, 'jwt-abc-123']])
    ;(globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        removeItem: (key: string) => store.delete(key),
      },
    }

    let capturedUrl = ''
    let capturedAuth: string | undefined
    globalThis.fetch = async (input, init) => {
      capturedUrl = String(input)
      const headers = new Headers(init?.headers)
      capturedAuth = headers.get('Authorization') ?? undefined
      return new Response(
        JSON.stringify({
          data: {
            party: { name: 'Janta Vikas Party', wardCount: '2' },
            wards: [{ id: 1, wardNo: '08', wardName: 'Ward 08 · Riverside', voterCount: '50' }],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }

    const result = await fetchFieldExecutiveParty()
    assert.match(capturedUrl, /\/field-executives\/my-party$/)
    assert.equal(capturedAuth, 'Bearer jwt-abc-123')
    assert.equal(result.party?.wardCount, 2)
    assert.equal(result.wards.length, 1)
    assert.equal(result.wards[0].voterCount, 50)
  })

  it('clears stored token and throws 401 FieldExecutivePartyError on unauthorized response', async () => {
    const store = new Map<string, string>([[fieldExecutiveTokenStorageKey, 'expired-token']])
    ;(globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        removeItem: (key: string) => store.delete(key),
      },
    }

    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })

    await assert.rejects(
      () => fetchFieldExecutiveParty(),
      (err: unknown) =>
        err instanceof FieldExecutivePartyError &&
        err.status === 401 &&
        err.message === 'Unauthorized',
    )
    assert.equal(store.has(fieldExecutiveTokenStorageKey), false)
  })
})
