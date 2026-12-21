import {
  isMessage,
  type PreviewMessage,
  PROTOCOL,
  SAMPLE_ATTRIBUTE,
  type StudioMessage,
} from '../protocol'

export {SAMPLE_ATTRIBUTE}

/** @public */
export interface SectionPreviewOptions {
  /**
   * Origins of the Studios allowed to drive this page. Defaults to the page's own origin, for a
   * Studio served by the same site.
   */
  origins?: string[]
}

type Distribute<T> = T extends unknown ? Omit<T, 'protocol'> : never

/**
 * Runs on the site page the section picker frames. The page renders its samples,
 * each wrapped in an element with `data-section-preview="<id>"` and the `hidden` attribute: the id is
 * the sample's `_key` when the Studio uses a section library, its type name otherwise.
 * This shows the sample the Studio asks for and reports its height, so the Studio can scale it
 * into the picker. Framework-agnostic: call it once the samples are in the DOM, and call the
 * returned function to stop.
 *
 * @public
 */
export function connectSectionPreview(options: SectionPreviewOptions = {}): () => void {
  const origins = options.origins ?? [window.location.origin]
  let studio: {window: NonNullable<MessageEvent['source']>; origin: string} | null = null
  let observer: ResizeObserver | null = null

  const samples = () => [...document.querySelectorAll<HTMLElement>(`[${SAMPLE_ATTRIBUTE}]`)]

  function post(message: Distribute<PreviewMessage>) {
    studio?.window.postMessage({protocol: PROTOCOL, ...message}, {targetOrigin: studio.origin})
  }

  function show(section: string | null) {
    observer?.disconnect()
    observer = null
    let shown: HTMLElement | undefined
    for (const sample of samples()) {
      // The first element with an id wins if the page renders it more than once.
      const match = !shown && sample.getAttribute(SAMPLE_ATTRIBUTE) === section
      sample.hidden = !match
      if (match) shown = sample
    }
    if (!shown || section === null) return
    // Report now: a sample that renders nothing (0 tall) never triggers the observer, and the
    // Studio shows it as having no preview.
    post({type: 'size', section, height: Math.ceil(shown.getBoundingClientRect().height)})
    observer = new ResizeObserver(([entry]) => {
      post({type: 'size', section, height: Math.ceil(entry.borderBoxSize[0].blockSize)})
    })
    observer.observe(shown)
  }

  function ready(): Distribute<PreviewMessage> {
    const sections = samples().map((sample) => sample.getAttribute(SAMPLE_ATTRIBUTE)!)
    return {type: 'ready', sections: [...new Set(sections)]}
  }

  function onMessage(event: MessageEvent) {
    if (!origins.includes(event.origin) || !event.source) return
    if (!isMessage<StudioMessage>(event.data)) return
    studio = {window: event.source, origin: event.origin}
    if (event.data.type === 'connect') post(ready())
    else if (event.data.type === 'show') show(event.data.section)
  }

  window.addEventListener('message', onMessage)
  // Announce ourselves too: the page can finish starting after the frame's `load` event, when the
  // Studio sends `connect`. A target origin that isn't the parent's drops the message.
  if (window.parent !== window) {
    for (const origin of origins) {
      window.parent.postMessage({protocol: PROTOCOL, ...ready()}, {targetOrigin: origin})
    }
  }
  return () => {
    window.removeEventListener('message', onMessage)
    observer?.disconnect()
  }
}
