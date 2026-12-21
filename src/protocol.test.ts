import {describe, expect, it} from 'vitest'

import {isMessage, PROTOCOL} from './protocol'

describe('isMessage', () => {
  it('accepts messages of this protocol', () => {
    expect(isMessage({protocol: PROTOCOL, type: 'connect'})).toBe(true)
    expect(isMessage({protocol: PROTOCOL, type: 'size', section: 'hero', height: 10})).toBe(true)
  })

  it('ignores other messages', () => {
    expect(isMessage(null)).toBe(false)
    expect(isMessage('connect')).toBe(false)
    expect(isMessage({type: 'connect'})).toBe(false)
    expect(isMessage({protocol: 'sanity-visual-editing', type: 'connect'})).toBe(false)
  })
})
