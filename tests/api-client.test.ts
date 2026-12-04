import assert from 'node:assert/strict'
import { describe, it, beforeEach, afterEach } from 'node:test'
import {
  appLanguageStorageKey,
  fieldExecutiveTokenStorageKey,
  getAuthHeaders,
  getBackendUrl,
  getStoredAuthToken,
  getStoredLanguage,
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
})
