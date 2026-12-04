import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import manifest from '../app/manifest'

describe('PWA manifest', () => {
  it('returns standalone manifest with icons and theme colors', () => {
    const data = manifest()
    assert.equal(data.short_name, 'VoterApp')
    assert.equal(data.display, 'standalone')
    assert.equal(data.start_url, '/')
    assert.equal(data.theme_color, '#d95424')
    assert.ok(Array.isArray(data.icons) && data.icons.length >= 2)
  })
})
