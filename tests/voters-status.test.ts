import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  additionalStatusColors,
  primaryStatusColors,
  statusColors,
} from '../lib/voter-status'
import { isVoterRecordStatus, voterRecordStatusOptions } from '../lib/voter-record-status'

describe('voter-status', () => {
  it('defines unique status ids and valid hex colors', () => {
    const ids = statusColors.map((item) => item.id)
    assert.equal(new Set(ids).size, statusColors.length)
    for (const item of statusColors) {
      assert.match(item.hex, /^#[0-9a-f]{6}$/i)
    }
  })

  it('splits primary and additional status colors cleanly without overlap', () => {
    assert.deepEqual(
      primaryStatusColors.map((item) => item.id),
      ['green', 'red', 'yellow', 'white'],
    )
    const primaryIds = new Set(primaryStatusColors.map((item) => item.id))
    for (const item of additionalStatusColors) {
      assert.equal(primaryIds.has(item.id), false)
    }
    assert.equal(
      primaryStatusColors.length + additionalStatusColors.length,
      statusColors.length,
    )
  })
})

describe('voter-record-status', () => {
  it('accepts all configured record statuses and rejects invalid values', () => {
    for (const option of voterRecordStatusOptions) {
      assert.equal(isVoterRecordStatus(option.id), true)
    }
    assert.equal(isVoterRecordStatus('unknown'), false)
    assert.equal(isVoterRecordStatus(''), false)
    assert.equal(isVoterRecordStatus(null), false)
  })
})
