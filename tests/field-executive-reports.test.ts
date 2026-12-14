import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  fetchExecutiveDailyVisitsTrend,
  fetchExecutiveWardVoterStatusCounts,
  fetchExecutiveReportStats,
  fetchExecutiveVoterCounts,
  FieldExecutiveReportError,
} from '../lib/field-executive-reports'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('fetchExecutiveVoterCounts', () => {
  it('normalizes nested data payload, ward fields, and default chart segments', async () => {
    let calledUrl = ''
    globalThis.fetch = async (input) => {
      calledUrl = String(input)
      return new Response(
        JSON.stringify({
          data: {
            totalVotersCount: '1250',
            visitedVotersCount: 850,
            supportsPercent: 76,
            wardStatusCounts: [
              { wardName: 'Ward 08 · Riverside', green: '30', yellow: 10, red: 5 },
              { wardNo: '03', green: 12, yellow: 4, red: 2 },
            ],
            chartSegments: [],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }

    const result = await fetchExecutiveVoterCounts({ wardName: 'Riverside', wardNo: '08' })
    assert.equal(
      calledUrl,
      'http://localhost:5000/api/field-executives/reports/voter-counts?wardName=Riverside&wardNo=08',
    )
    assert.equal(result.totalVotersCount, 1250)
    assert.equal(result.visitedVotersCount, 850)
    assert.equal(result.supportsPercent, 76)
    assert.deepEqual(result.wardStatusCounts, [
      { ward: 'Ward 08 · Riverside', green: 30, yellow: 10, red: 5 },
      { ward: 'Ward 03', green: 12, yellow: 4, red: 2 },
    ])
    assert.deepEqual(
      result.chartSegments.map((s) => s.key),
      ['green', 'yellow', 'red'],
    )
  })

  it('throws FieldExecutiveReportError with status on error responses', async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: 'Please sign in to view voter counts.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })

    await assert.rejects(
      () => fetchExecutiveVoterCounts(),
      (err: unknown) =>
        err instanceof FieldExecutiveReportError &&
        err.status === 401 &&
        err.message === 'Please sign in to view voter counts.',
    )
  })
})

describe('fetchExecutiveWardVoterStatusCounts', () => {
  it('counts all configured voter colors for the selected ward', async () => {
    const voters = [
      { id: 1, fullName: 'Green Voter', status: 'loyal' },
      { id: 2, fullName: 'Red Voter', colorCode: 'red' },
      { id: 3, fullName: 'Yellow Voter', status: 'neutral' },
      { id: 4, fullName: 'White Voter', status: 'other' },
      { id: 5, fullName: 'Chocolaty Voter', colorCode: 'chocolate' },
      { id: 6, fullName: 'Orange Voter', colorCode: 'orange' },
      { id: 7, fullName: 'Blue Voter', status: 'blue' },
      { id: 8, fullName: 'Violet Voter', colorCode: 'violet' },
      { id: 9, fullName: 'Pink Voter', colorCode: 'pink' },
      { id: 10, fullName: 'Unclassified Voter' },
    ]
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          data: {
            totalVotersCount: 10,
            visitedVotersCount: 3,
            supportsPercent: 33,
            wardStatusCounts: [
              { wardNo: '08', wardName: 'Riverside', totalVoters: 10, green: 1, yellow: 1, red: 1 },
            ],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )

    const result = await fetchExecutiveWardVoterStatusCounts(
      { wardNo: '08', wardName: 'Riverside' },
    )

    assert.equal(result.totalVoters, 10)
    assert.equal(result.classifiedVoters, 3)
    assert.equal(result.unclassifiedVoters, 7)
    assert.equal(result.colorCounts.green, 1)
    assert.equal(result.colorCounts.yellow, 1)
    assert.equal(result.colorCounts.red, 1)
  })
})

describe('fetchExecutiveReportStats', () => {
  it('throws 502 FieldExecutiveReportError when network fails', async () => {
    globalThis.fetch = async () => {
      throw new Error('network down')
    }

    await assert.rejects(
      () => fetchExecutiveReportStats(),
      (err: unknown) => err instanceof FieldExecutiveReportError && err.status === 502,
    )
  })
})

describe('fetchExecutiveDailyVisitsTrend', () => {
  it('fetches day-wise visit trend from /field-executives/reports/daily-visits-trend', async () => {
    let calledUrl = ''
    globalThis.fetch = async (input: string | URL | Request) => {
      calledUrl = String(input)
      return new Response(
        JSON.stringify({
          role: 'pr_office_executive',
          visitType: 'pr_office_visit',
          partyCode: 'SHIVSENA',
          totalVisits: 5,
          counts: { Sunday: 0, Monday: 2, Tuesday: 1, Wednesday: 2 },
          trend: [
            { day: 'Sunday', shortDay: 'Sun', dayIndex: 0, count: 0 },
            { day: 'Monday', shortDay: 'Mon', dayIndex: 1, count: 2 },
            { day: 'Tuesday', shortDay: 'Tue', dayIndex: 2, count: 1 },
            { day: 'Wednesday', shortDay: 'Wed', dayIndex: 3, count: 2 },
            { day: 'Thursday', shortDay: 'Thu', dayIndex: 4, count: 0 },
            { day: 'Friday', shortDay: 'Fri', dayIndex: 5, count: 0 },
            { day: 'Saturday', shortDay: 'Sat', dayIndex: 6, count: 0 },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }

    const res = await fetchExecutiveDailyVisitsTrend()
    assert.equal(calledUrl, 'http://localhost:5000/api/field-executives/reports/daily-visits-trend')
    assert.equal(res.totalVisits, 5)
    assert.equal(res.trend.length, 7)
    assert.equal(res.trend[1].shortDay, 'Mon')
    assert.equal(res.trend[1].count, 2)
  })
})
