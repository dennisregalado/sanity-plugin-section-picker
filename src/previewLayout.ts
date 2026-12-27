import type {GeneralPreviewLayoutKey} from 'sanity'

/** Up to this many items keep Sanity's normal rows. */
const MAX_DEFAULT_ITEMS = 3

/**
 * The preview layout for an array's items: Sanity's normal rows while there are only a few, then
 * its one-line `compact` rows, so a long page stays easy to scan and reorder.
 */
export function getPreviewLayout(itemCount: number): GeneralPreviewLayoutKey {
  return itemCount <= MAX_DEFAULT_ITEMS ? 'default' : 'compact'
}
