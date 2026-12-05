import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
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
            data: voters,
            pagination: { page: 1, limit: 20, offset: 0, total: voters.length },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )

    const result = await fetchExecutiveWardVoterStatusCounts(
      { wardNo: '08', wardName: 'Riverside' },
    )

    assert.equal(result.totalVoters, 10)
    assert.equal(result.classifiedVoters, 9)
    assert.equal(result.unclassifiedVoters, 1)
    assert.deepEqual(result.colorCounts, {
      green: 1,
      red: 1,
      yellow: 1,
      white: 1,
      chocolaty: 1,
      orange: 1,
      blue: 1,
      violet: 1,
      pink: 1,
    })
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
