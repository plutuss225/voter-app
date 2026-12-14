import assert from 'node:assert/strict'
import { describe, it, beforeEach, afterEach } from 'node:test'
import {
  fieldExecutiveProfileQueryOptions,
  FieldExecutiveProfileError,
} from '../lib/field-executive-profile'
import {
  appLanguageStorageKey,
  fieldExecutiveTokenStorageKey,
  getStoredUserRole,
  userRoleStorageKey,
} from '../lib/api-client'

describe('fieldExecutiveProfileQueryOptions', () => {
  const originalFetch = globalThis.fetch
  const originalWindow = globalThis.window

  beforeEach(() => {
    const store = new Map<string, string>([
      [fieldExecutiveTokenStorageKey, 'prof-token'],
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

  it('fetches profile with Bearer token and x-lang header', async () => {
    let calledUrl = ''
    let calledHeaders: Record<string, string> = {}

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      calledUrl = String(input)
      calledHeaders = (init?.headers ?? {}) as Record<string, string>
      return new Response(
        JSON.stringify({
          fieldExecutive: {
            id: 6,
            name: 'Asha',
            partyCode: 'PTY-01',
            partyName: 'Janata',
            role: 'event_executive',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as typeof fetch

    const queryFn = fieldExecutiveProfileQueryOptions.queryFn
    assert.ok(queryFn)
    const profile = await queryFn({} as never)

    assert.equal(calledUrl, 'http://localhost:5000/api/field-executives/me')
    assert.equal(calledHeaders.Authorization, 'Bearer prof-token')
    assert.equal(calledHeaders['x-lang'], 'mr')
    assert.equal(profile.name, 'Asha')
    assert.equal(profile.role, 'event_executive')
    assert.equal(window.localStorage.getItem(userRoleStorageKey), 'event_executive')
    assert.equal(getStoredUserRole(), 'event_executive')
  })

  it('throws FieldExecutiveProfileError on non-ok response', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch

    const queryFn = fieldExecutiveProfileQueryOptions.queryFn
    assert.ok(queryFn)
    await assert.rejects(
      async () => await queryFn({} as never),
      (err: unknown) => err instanceof FieldExecutiveProfileError && err.status === 401,
    )
  })
})
