import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { extractVoterIdFromText } from '../lib/voter-card-ocr'

describe('extractVoterIdFromText', () => {
  it('extracts standard EPIC numbers like SAO8313488 and NCS1694975', () => {
    assert.equal(
      extractVoterIdFromText('ELECTION COMMISSION OF INDIA\nSAO8313488\nName: Sumit Maharana'),
      'SAO8313488',
    )
    assert.equal(
      extractVoterIdFromText('IDENTITY CARD\nNCS1694975\nElector Name'),
      'NCS1694975',
    )
  })

  it('recovers from common OCR character confusions', () => {
    assert.equal(extractVoterIdFromText('SA0831348B'), 'SAO8313488')
  })

  it('returns null when no valid EPIC is present', () => {
    assert.equal(extractVoterIdFromText('Name: Sumit Maharana'), null)
  })
})
