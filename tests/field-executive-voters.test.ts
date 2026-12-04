import assert from 'node:assert/strict'
import { describe, it, beforeEach, afterEach } from 'node:test'
import {
  fetchExecutiveVotersPage,
  FieldExecutiveVotersError,
} from '../lib/field-executive-voters'
import { appLanguageStorageKey, fieldExecutiveTokenStorageKey } from '../lib/api-client'

describe('fetchExecutiveVotersPage', () => {
  const originalFetch = globalThis.fetch
  const originalWindow = globalThis.window

  beforeEach(() => {
    const store = new Map<string, string>([
      [fieldExecutiveTokenStorageKey, 'voter-token'],
      [appLanguageStorageKey, 'mr'],
    ])
    ;(globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
        removeItem: (key: string) => store.delete(key),
      },
    }
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    ;(globalThis as unknown as { window: unknown }).window = originalWindow
  })

  it('prefers wardNo over wardName and sends lang=mr with Authorization header', async () => {
    let calledUrl = ''
    let calledHeaders: Record<string, string> = {}

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      calledUrl = String(input)
      calledHeaders = (init?.headers ?? {}) as Record<string, string>
      return new Response(
        JSON.stringify({
          ward: { id: 1, wardNo: '24', wardName: 'शास्त्री नगर - प्रभाग 24' },
          data: [{ id: 101, fullName: 'रमेश पाटील', epicNumber: 'ABC1234567' }],
          pagination: { page: 1, limit: 20, offset: 0, total: 1, totalPages: 1, hasMore: false },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as typeof fetch

    const result = await fetchExecutiveVotersPage(
      { wardNo: '24', wardName: 'शास्त्री नगर - प्रभाग 24', search: 'रमेश' },
      { page: 1, offset: 0, limit: 20 },
    )

    assert.equal(
      calledUrl,
      'http://localhost:5000/api/field-executives/voters?wardNo=24&page=1&offset=0&limit=20&search=%E0%A4%B0%E0%A4%AE%E0%A5%87%E0%A4%B6&lang=mr',
    )
    assert.equal(calledHeaders.Authorization, 'Bearer voter-token')
    assert.equal(calledHeaders['x-lang'], 'mr')
    assert.equal(result.data.length, 1)
    assert.equal(result.data[0].fullName, 'रमेश पाटील')
  })

  it('throws 502 FieldExecutiveVotersError when network fails', async () => {
    globalThis.fetch = (async () => {
      throw new Error('Network error')
    }) as typeof fetch

    await assert.rejects(
      () => fetchExecutiveVotersPage({ wardName: 'Ward 1' }, { page: 1, offset: 0, limit: 20 }),
      (err: unknown) => err instanceof FieldExecutiveVotersError && err.status === 502,
    )
  })
})
