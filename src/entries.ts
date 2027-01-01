import type {ComponentType, ReactNode} from 'react'
import type {SchemaType} from 'sanity'

import type {SectionFamily} from './types'

/** An item of the section library's array. */
export type Sample = {_key: string; _type: string; [field: string]: unknown}

/** Something the picker can insert. */
export interface Variant {
  /** Unique among the picker's variants. */
  key: string
  type: SchemaType
  /** The sample's id on the preview page, or `null` when there is nothing to show. */
  preview: string | null
  /** The library sample inserted as a copy, or `null` to insert an empty item. */
  sample: Sample | null
}

/** A row of the picker's list. With more than one variant, it opens a nested list. */
export interface Entry {
  key: string
  title: string
  icon: ComponentType | ReactNode | undefined
  /** The type names it covers, for the insert menu's group tabs. */
  types: string[]
  variants: Variant[]
}

export function typeTitle(schemaType: SchemaType): string {
  return schemaType.title ?? schemaType.name
}

export function typeIcon(schemaType: SchemaType): ComponentType | ReactNode | undefined {
  for (let type: SchemaType | undefined = schemaType; type; type = type.type) {
    if (type.icon) return type.icon
  }
  return undefined
}

function isSample(value: unknown): value is Sample {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Sample)._key === 'string' &&
    typeof (value as Sample)._type === 'string'
  )
}

export function toSamples(value: unknown): Sample[] {
  return Array.isArray(value) ? value.filter(isSample) : []
}

/**
 * The picker's rows, in the array's type order: a family takes the place of its first member.
 * `samples` is the library's samples, or `null` when there is no library: then each type has one
 * variant, previewed by its type name.
 */
export function buildEntries(
  schemaTypes: SchemaType[],
  families: SectionFamily[],
  samples: Sample[] | null,
): Entry[] {
  const byType = new Map<string, Sample[]>()
  for (const sample of samples ?? []) {
    byType.set(sample._type, [...(byType.get(sample._type) ?? []), sample])
  }

  function variantsOf(type: SchemaType): Variant[] {
    const own = byType.get(type.name)
    if (own) return own.map((sample) => ({key: sample._key, type, preview: sample._key, sample}))
    return [{key: type.name, type, preview: samples ? null : type.name, sample: null}]
  }

  const entries: Entry[] = []
  const added = new Set<string>()
  for (const type of schemaTypes) {
    const family = families.find((entry) => entry.of.includes(type.name))
    if (!family) {
      entries.push({
        key: type.name,
        title: typeTitle(type),
        icon: typeIcon(type),
        types: [type.name],
        variants: variantsOf(type),
      })
      continue
    }
    if (added.has(family.name)) continue
    added.add(family.name)
    const members = family.of
      .map((name) => schemaTypes.find((entry) => entry.name === name))
      .filter((member): member is SchemaType => member !== undefined)
    entries.push({
      key: `family:${family.name}`,
      title: family.title,
      icon: family.icon ?? typeIcon(members[0]),
      types: members.map((member) => member.name),
      variants: members.flatMap(variantsOf),
    })
  }
  return entries
}

function randomKey(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}

/**
 * A copy of a sample to insert, under a new key. Nested keys only need to be unique within their
 * own array, and Portable Text refers to its mark definitions by key, so they stay as they are, as
 * with Sanity's own "Duplicate".
 */
export function copySample(sample: Sample): Sample {
  return {...structuredClone(sample), _key: randomKey()}
}

/**
 * The item a variant inserts: a copy of its sample, or an empty item of its type, as Sanity's own
 * insert creates one.
 */
export function createItem(variant: Variant): {_key: string; _type?: string} {
  if (variant.sample) return copySample(variant.sample)
  return variant.type.name === 'object'
    ? {_key: randomKey()}
    : {_type: variant.type.name, _key: randomKey()}
}
