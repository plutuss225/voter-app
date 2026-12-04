import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { translate } from '../lib/translations'

describe('translate', () => {
  it('returns the original English text when language is en', () => {
    assert.equal(translate('Total Voters', 'en'), 'Total Voters')
    assert.equal(translate('Quick Actions', 'en'), 'Quick Actions')
  })

  it('returns the Marathi translation when language is mr', () => {
    assert.equal(translate('Home', 'mr'), 'मुख्यपृष्ठ')
    assert.equal(translate('Search voters', 'mr'), 'मतदार शोधा')
    assert.equal(translate('Shivsena', 'mr'), 'शिवसेना')
  })

  it('falls back to the original key when no translation exists', () => {
    assert.equal(translate('Untranslated Custom Key', 'mr'), 'Untranslated Custom Key')
  })

  it('interpolates placeholder values in both English and Marathi', () => {
    assert.equal(
      translate('{count} voters in {ward}', 'en', { count: 42, ward: 'Ward 08' }),
      '42 voters in Ward 08',
    )
    assert.equal(
      translate('{status}: {count}', 'mr', { status: 'हिरवा', count: 12 }),
      'हिरवा: 12',
    )
  })

  it('preserves unmatched placeholders', () => {
    assert.equal(translate('Hello {name}', 'en', {}), 'Hello {name}')
  })
})
