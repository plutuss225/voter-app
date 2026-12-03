import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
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
