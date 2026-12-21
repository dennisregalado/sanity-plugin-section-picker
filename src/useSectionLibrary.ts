import {useEffect, useState} from 'react'
import {useClient} from 'sanity'

import {type Sample, toSamples} from './entries'
import type {SectionLibraryOptions} from './types'

const QUERY = '*[_type == $type][0]'

/**
 * The library's samples, draft first: `undefined` while the first fetch runs, `null` without a
 * library. Fetched when the field mounts and again each time the picker opens, so it's ready when
 * the picker is and stays current.
 */
export function useSectionLibrary(
  library: SectionLibraryOptions | null,
  open: boolean,
): Sample[] | null | undefined {
  const client = useClient({apiVersion: '2025-02-19'})
  const [samples, setSamples] = useState<Sample[] | undefined>(undefined)
  const loaded = samples !== undefined

  useEffect(() => {
    if (!library || (loaded && !open)) return undefined
    let current = true
    client
      .fetch<Record<string, unknown> | null>(QUERY, {type: library.type}, {perspective: 'drafts'})
      .then(
        (document) => current && setSamples(toSamples(document?.[library.field])),
        () => current && setSamples((previous) => previous ?? []),
      )
    return () => {
      current = false
    }
  }, [client, library, loaded, open])

  return library ? samples : null
}
