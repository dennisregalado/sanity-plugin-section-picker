/**
 * Messages between the Studio's section picker and the site page it frames. The Studio opens the
 * conversation (`connect`) once the frame has loaded; the page answers to that window and origin
 * only.
 */
export const PROTOCOL = 'sanity-section-picker'

/** The attribute that marks each sample on the preview page, set to the section's type name. */
export const SAMPLE_ATTRIBUTE = 'data-section-preview'

/** Studio → preview page. */
export type StudioMessage =
  | {protocol: typeof PROTOCOL; type: 'connect'}
  /** Show one sample, hiding the rest; `null` hides them all. */
  | {protocol: typeof PROTOCOL; type: 'show'; section: string | null}

/** Preview page → Studio. */
export type PreviewMessage =
  /** The page is listening; `sections` are the type names it has a sample for. */
  | {protocol: typeof PROTOCOL; type: 'ready'; sections: string[]}
  /** The shown sample's rendered height in CSS pixels, sent when shown and whenever it changes. */
  | {protocol: typeof PROTOCOL; type: 'size'; section: string; height: number}

export function isMessage<T extends StudioMessage | PreviewMessage>(data: unknown): data is T {
  return (
    typeof data === 'object' &&
    data !== null &&
    (data as {protocol?: unknown}).protocol === PROTOCOL
  )
}
