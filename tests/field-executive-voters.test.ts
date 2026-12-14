import assert from 'node:assert/strict'
import { describe, it, beforeEach, afterEach } from 'node:test'
import {
  fetchEventVisitsPage,
  fetchExecutiveEvents,
  fetchExecutiveVotersPage,
  fetchPrOfficeVisitsPage,
  fetchVoterVisitedEvents,
  FieldExecutiveVotersError,
  incrementPrOfficeVisit,
  recordExecutiveEventVisit,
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

  it('calls role-scoped PR office and event visit endpoints and parses counts', async () => {
    const calls: Array<{ url: string; method?: string; body?: string }> = []
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      calls.push({
        url: String(input),
        method: init?.method,
        body: typeof init?.body === 'string' ? init.body : undefined,
      })
      return new Response(
        JSON.stringify({
          id: 101,
          fullName: 'Ramesh Patil',
          total_pr_visit_count: 3,
          pr_visit_reasons: ['Document Verification'],
          event_visit_count: 2,
          visited_event_ids: [1, 4],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as typeof fetch

    const prUpdated = await incrementPrOfficeVisit(101, 'Document Verification')
    assert.equal(prUpdated.totalPrVisitCount, 3)
    assert.deepEqual(prUpdated.prVisitReasons, ['Document Verification'])

    const evUpdated = await recordExecutiveEventVisit(101, 4)
    assert.equal(evUpdated.eventVisitCount, 2)
    assert.deepEqual(evUpdated.visitedEventIds, [1, 4])

    assert.equal(calls[0].url, 'http://localhost:5000/api/field-executives/voters/101/pr-office-visit')
    assert.equal(calls[0].method, 'PATCH')
    assert.equal(calls[0].body, JSON.stringify({ reason: 'Document Verification' }))
    assert.equal(calls[1].url, 'http://localhost:5000/api/field-executives/voters/101/event-visit')
    assert.equal(calls[1].method, 'PATCH')
    assert.equal(calls[1].body, JSON.stringify({ eventId: 4 }))
  })

  it('fetches active events for event_executive from /field-executives/events', async () => {
    let calledUrl = ''
    let calledHeaders: Record<string, string> = {}

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      calledUrl = String(input)
      calledHeaders = (init?.headers ?? {}) as Record<string, string>
      return new Response(
        JSON.stringify({
          events: [
            { id: 1, eventName: 'Delhi Sabha' },
            { id: 2, eventName: 'Ward 24 Townhall' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as typeof fetch

    const events = await fetchExecutiveEvents('Sabha')
    assert.equal(calledUrl, 'http://localhost:5000/api/field-executives/events?search=Sabha')
    assert.equal(calledHeaders.Authorization, 'Bearer voter-token')
    assert.deepEqual(events, [
      {
        id: 1,
        partyId: null,
        partyCode: null,
        eventName: 'Delhi Sabha',
        place: null,
        location: null,
        eventDate: null,
        description: null,
        visitedAt: null,
      },
      {
        id: 2,
        partyId: null,
        partyCode: null,
        eventName: 'Ward 24 Townhall',
        place: null,
        location: null,
        eventDate: null,
        description: null,
        visitedAt: null,
      },
    ])
  })

  it('fetches voter visited events from /field-executives/voters/:id/events', async () => {
    let calledUrl = ''
    let calledHeaders: Record<string, string> = {}

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      calledUrl = String(input)
      calledHeaders = (init?.headers ?? {}) as Record<string, string>
      return new Response(
        JSON.stringify({
          voterId: 101,
          event_visit_count: 2,
          visited_event_ids: [1, 2],
          events: [
            {
              id: 2,
              eventName: 'Ward 24 Townhall',
              place: 'Hall',
              location: 'Ward 24',
              visitedAt: '07 Dec 2026, 03:30 pm',
            },
            {
              id: 1,
              eventName: 'Delhi Sabha',
              place: 'Ground',
              location: 'Delhi',
              visitedAt: '06 Dec 2026, 11:00 am',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as typeof fetch

    const res = await fetchVoterVisitedEvents(101)
    assert.equal(calledUrl, 'http://localhost:5000/api/field-executives/voters/101/events')
    assert.equal(calledHeaders.Authorization, 'Bearer voter-token')
    assert.equal(res.eventVisitCount, 2)
    assert.deepEqual(res.visitedEventIds, [1, 2])
    assert.equal(res.events[0].eventName, 'Ward 24 Townhall')
    assert.equal(res.events[0].visitedAt, '07 Dec 2026, 03:30 pm')
  })

  it('fetches PR office visits with search and date filters', async () => {
    let calledUrl = ''
    let calledHeaders: Record<string, string> = {}

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      calledUrl = String(input)
      calledHeaders = (init?.headers ?? {}) as Record<string, string>
      return new Response(
        JSON.stringify({
          data: [
            {
              id: 41,
              voterId: 101,
              epicNumber: 'ABC1234567',
              fullName: 'Ramesh Patil',
              mobile: '9876543210',
              wardNo: 12,
              reason: 'Water Supply Issue',
              total_pr_visit_count: 3,
              pr_visit_reasons: ['Water Supply Issue'],
              visitedAt: '07 Dec 2026, 04:00 pm',
            },
          ],
          pagination: {
            page: 1,
            offset: 0,
            limit: 20,
            total: 1,
            hasMore: false,
            hasNextPage: false,
            nextPage: null,
            nextOffset: null,
            nextLimit: 10,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as typeof fetch

    const res = await fetchPrOfficeVisitsPage(
      { voterId: 101, search: 'Ramesh', date: '2026-12-07' },
      { page: 1, offset: 0, limit: 20 },
    )
    assert.equal(
      calledUrl,
      'http://localhost:5000/api/field-executives/pr-office-visits?page=1&offset=0&limit=20&voterId=101&search=Ramesh&date=2026-12-07',
    )
    assert.equal(calledHeaders.Authorization, 'Bearer voter-token')
    assert.equal(res.data.length, 1)
    assert.equal(res.data[0].fullName, 'Ramesh Patil')
    assert.equal(res.data[0].reason, 'Water Supply Issue')
    assert.equal(res.data[0].totalPrVisitCount, 3)
    assert.equal(res.pagination.total, 1)
  })

  it('fetches event visits with search, eventId, and date range filters', async () => {
    let calledUrl = ''
    let calledHeaders: Record<string, string> = {}

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      calledUrl = String(input)
      calledHeaders = (init?.headers ?? {}) as Record<string, string>
      return new Response(
        JSON.stringify({
          data: [
            {
              id: 77,
              eventId: 5,
              eventName: 'Ward 12 Sabha',
              place: 'Community Hall',
              location: 'Ward 12',
              voterId: 202,
              epicNumber: 'XYZ7654321',
              fullName: 'Sunita Deshmukh',
              mobile: '9123456789',
              wardNo: 12,
              event_visit_count: 2,
              visited_event_ids: [5, 2],
              visitedAt: '07 Dec 2026, 05:15 pm',
            },
          ],
          pagination: {
            page: 1,
            offset: 0,
            limit: 20,
            total: 1,
            hasMore: false,
            hasNextPage: false,
            nextPage: null,
            nextOffset: null,
            nextLimit: 10,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as typeof fetch

    const res = await fetchEventVisitsPage(
      {
        search: 'Sunita',
        eventId: 5,
        startDate: '2026-12-01',
        endDate: '2026-12-07',
      },
      { page: 1, offset: 0, limit: 20 },
    )
    assert.equal(
      calledUrl,
      'http://localhost:5000/api/field-executives/event-visits?page=1&offset=0&limit=20&search=Sunita&eventId=5&startDate=2026-12-01&endDate=2026-12-07',
    )
    assert.equal(calledHeaders.Authorization, 'Bearer voter-token')
    assert.equal(res.data.length, 1)
    assert.equal(res.data[0].eventName, 'Ward 12 Sabha')
    assert.equal(res.data[0].fullName, 'Sunita Deshmukh')
    assert.equal(res.data[0].eventVisitCount, 2)
    assert.deepEqual(res.data[0].visitedEventIds, [5, 2])
  })
})
