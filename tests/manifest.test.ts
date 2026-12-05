import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import manifest from '../app/manifest'

describe('PWA manifest', () => {
  it('uses the Voter Information System branding and install icon sizes', () => {
    const data = manifest()
    assert.equal(data.name, 'Voter Information System')
    assert.equal(data.short_name, 'Voter App')
    assert.equal(data.display, 'standalone')
    assert.equal(data.start_url, '/')
    assert.equal(data.theme_color, '#FF7900')
    assert.equal(data.background_color, '#FFFFFF')
    assert.ok(Array.isArray(data.icons))
    assert.deepEqual(
      data.icons.map(({ src, sizes, type }) => ({ src, sizes, type })),
      [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
      ],
    )
  })
})
