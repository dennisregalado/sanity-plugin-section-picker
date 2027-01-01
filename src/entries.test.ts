import type {SchemaType} from 'sanity'
import {describe, expect, it} from 'vitest'

import {buildEntries, copySample, createItem, type Sample, toSamples} from './entries'

const type = (name: string, title: string) => ({name, title, jsonType: 'object'}) as SchemaType
const types = [type('hero', 'Hero'), type('faq', 'FAQ'), type('imageHero', 'Image Hero')]
const heroes = [{name: 'heroes', title: 'Heroes', of: ['imageHero', 'hero']}]

describe('buildEntries', () => {
  it('lists each type with one variant, previewed by type name, without a library', () => {
    const entries = buildEntries(types, [], null)
    expect(entries.map((entry) => entry.title)).toEqual(['Hero', 'FAQ', 'Image Hero'])
    expect(entries[0].variants).toMatchObject([{preview: 'hero', sample: null}])
  })

  it('puts a family where its first member is, with its members in the family order', () => {
    const entries = buildEntries(types, heroes, null)
    expect(entries.map((entry) => entry.title)).toEqual(['Heroes', 'FAQ'])
    expect(entries[0].types).toEqual(['imageHero', 'hero'])
    expect(entries[0].variants.map((variant) => variant.type.name)).toEqual(['imageHero', 'hero'])
  })

  it('makes each library sample a variant, previewed by its key', () => {
    const samples: Sample[] = [
      {_key: 'a', _type: 'hero', title: 'Light'},
      {_key: 'b', _type: 'hero', title: 'Dark'},
    ]
    const entries = buildEntries(types, [], samples)
    expect(entries[0].variants).toMatchObject([
      {key: 'a', preview: 'a', sample: samples[0]},
      {key: 'b', preview: 'b', sample: samples[1]},
    ])
    // A type without a sample inserts an empty item and has no preview.
    expect(entries[1].variants).toMatchObject([{preview: null, sample: null}])
  })

  it('skips family members the array does not allow', () => {
    const entries = buildEntries(types, [{name: 'x', title: 'X', of: ['hero', 'missing']}], null)
    expect(entries[0].types).toEqual(['hero'])
  })
})

describe('toSamples', () => {
  it('keeps keyed, typed objects', () => {
    expect(toSamples([{_key: 'a', _type: 'hero'}, {_type: 'faq'}, 'x', null])).toEqual([
      {_key: 'a', _type: 'hero'},
    ])
    expect(toSamples(undefined)).toEqual([])
  })
})

describe('copySample', () => {
  it('copies the content under a new key, keeping nested keys', () => {
    const sample: Sample = {
      _key: 'a',
      _type: 'hero',
      content: [{_key: 'block', _type: 'block', markDefs: [{_key: 'link', _type: 'link'}]}],
    }
    const copy = copySample(sample)
    expect(copy._key).not.toBe('a')
    expect(copy._key).toMatch(/^[0-9a-f]{12}$/)
    expect(copy.content).toEqual(sample.content)
    expect(copy.content).not.toBe(sample.content)
  })
})

describe('createItem', () => {
  it('creates an empty item of the type without a sample, as Sanity does', () => {
    const item = createItem({key: 'hero', type: types[0], preview: 'hero', sample: null})
    expect(item).toEqual({_type: 'hero', _key: expect.stringMatching(/^[0-9a-f]{12}$/)})
  })

  it('copies the sample under a new key', () => {
    const sample: Sample = {_key: 'a1', _type: 'hero', heading: 'Hi'}
    const item = createItem({key: 'a1', type: types[0], preview: 'a1', sample})
    expect(item).toMatchObject({_type: 'hero', heading: 'Hi'})
    expect(item._key).not.toBe('a1')
  })
})
