import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { voters, wards } from '../lib/voters-data'
import { cn } from '../lib/utils'

describe('voters-data', () => {
  it('assigns every voter to a valid ward and unique ID/EPIC', () => {
    assert.ok(wards.length > 0)
    assert.ok(voters.length > 0)

    const wardSet = new Set(wards)
    const idSet = new Set<string>()
    const epicSet = new Set<string>()

    for (const voter of voters) {
      assert.equal(wardSet.has(voter.ward), true, `Invalid ward for ${voter.id}`)
      assert.equal(idSet.has(voter.id), false, `Duplicate voter id ${voter.id}`)
      assert.equal(epicSet.has(voter.epicNumber), false, `Duplicate EPIC ${voter.epicNumber}`)
      idSet.add(voter.id)
      epicSet.add(voter.epicNumber)
      assert.ok(voter.age >= 18, `Voter ${voter.id} must be at least 18`)
    }
  })
})

describe('cn utility', () => {
  it('merges conflicting Tailwind utility classes', () => {
    assert.equal(cn('px-2 py-1', 'px-4'), 'py-1 px-4')
    assert.equal(cn('text-sm', false && 'hidden', 'font-bold'), 'text-sm font-bold')
  })
})
