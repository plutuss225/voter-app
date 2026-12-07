import assert from 'node:assert/strict'
import { describe, it, beforeEach, afterEach } from 'node:test'
import {
  appLanguageStorageKey,
  clearExecutiveAuthStorage,
  clearStoredUserRole,
  fieldExecutiveTokenStorageKey,
  getAuthHeaders,
  getBackendUrl,
  getStoredAuthToken,
  getStoredLanguage,
  getStoredUserRole,
  getUserRoleLabel,
  hasExecutiveRole,
  normalizeUserRole,
  setStoredUserRole,
  userRoleStorageKey,
} from '../lib/api-client'

describe('api-client', () => {
  const originalWindow = globalThis.window
  const originalBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL

  beforeEach(() => {
    const store = new Map<string, string>()
    ;(globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value)
        },
        removeItem: (key: string) => {
          store.delete(key)
        },
      },
    }
  })

  afterEach(() => {
    ;(globalThis as unknown as { window: unknown }).window = originalWindow
    if (originalBaseUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_BASE_URL
    } else {
      process.env.NEXT_PUBLIC_API_BASE_URL = originalBaseUrl
    }
  })

  it('builds backend URLs with NEXT_PUBLIC_API_BASE_URL or localhost fallback', () => {
    delete process.env.NEXT_PUBLIC_API_BASE_URL
    assert.equal(getBackendUrl('field-executives/me'), 'http://localhost:5000/api/field-executives/me')

    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.com/api/'
    assert.equal(getBackendUrl('/field-executives/voters'), 'https://api.example.com/api/field-executives/voters')
  })

  it('reads auth token and language from localStorage', () => {
    assert.equal(getStoredAuthToken(), null)
    assert.equal(getStoredLanguage(), 'en')

    window.localStorage.setItem(fieldExecutiveTokenStorageKey, 'tok-123')
    window.localStorage.setItem(appLanguageStorageKey, 'mr')

    assert.equal(getStoredAuthToken(), 'tok-123')
    assert.equal(getStoredLanguage(), 'mr')
  })

  it('includes x-lang, Accept-Language, and Authorization in getAuthHeaders', () => {
    window.localStorage.setItem(fieldExecutiveTokenStorageKey, 'tok-abc')
    window.localStorage.setItem(appLanguageStorageKey, 'mr')

    assert.deepEqual(getAuthHeaders({ 'Content-Type': 'application/json' }), {
      'x-lang': 'mr',
      'Accept-Language': 'mr',
      Authorization: 'Bearer tok-abc',
      'Content-Type': 'application/json',
    })
  })

  it('normalizes, stores, checks, and clears user roles in localStorage', () => {
    assert.equal(getStoredUserRole(), null)
    assert.equal(normalizeUserRole('Event Executive'), 'event_executive')
    assert.equal(normalizeUserRole('pr-office-executive'), 'pr_office_executive')
    assert.equal(normalizeUserRole('unknown_role'), null)

    assert.equal(setStoredUserRole('event_executive'), 'event_executive')
    assert.equal(window.localStorage.getItem(userRoleStorageKey), 'event_executive')
    assert.equal(getStoredUserRole(), 'event_executive')
    assert.equal(getUserRoleLabel('event_executive'), 'Event Executive')
    assert.equal(hasExecutiveRole(['event_executive']), true)
    assert.equal(hasExecutiveRole(['pr_office_executive']), false)

    clearStoredUserRole()
    assert.equal(getStoredUserRole(), null)

    window.localStorage.setItem(fieldExecutiveTokenStorageKey, 'tok-xyz')
    setStoredUserRole('pr_office_executive')
    clearExecutiveAuthStorage()
    assert.equal(getStoredAuthToken(), null)
    assert.equal(getStoredUserRole(), null)
  })
})
