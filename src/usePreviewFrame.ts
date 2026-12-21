import {useCallback, useEffect, useMemo, useState} from 'react'

import {isMessage, type PreviewMessage, PROTOCOL, type StudioMessage} from './protocol'

type Distribute<T> = T extends unknown ? Omit<T, 'protocol'> : never

export interface PreviewFrame {
  /** Attach to the `<iframe>`. */
  attach: (frame: HTMLIFrameElement | null) => void
  /** Type names the page has a sample for; `null` until the page is ready. */
  sections: ReadonlySet<string> | null
  /** The sample the page is showing and its height, as last reported. */
  shown: {section: string; height: number} | null
  show: (section: string | null) => void
}

/** The Studio's end of the conversation with the preview page (see `./protocol`). */
export function usePreviewFrame(src: string): PreviewFrame {
  const [frame, setFrame] = useState<HTMLIFrameElement | null>(null)
  const [sections, setSections] = useState<ReadonlySet<string> | null>(null)
  const [shown, setShown] = useState<PreviewFrame['shown']>(null)
  const origin = useMemo(() => new URL(src, window.location.href).origin, [src])

  const post = useCallback(
    (message: Distribute<StudioMessage>) => {
      frame?.contentWindow?.postMessage({protocol: PROTOCOL, ...message}, origin)
    },
    [frame, origin],
  )

  useEffect(() => {
    if (!frame) return undefined
    function onMessage(event: MessageEvent) {
      if (event.source !== frame?.contentWindow || event.origin !== origin) return
      const data = event.data
      if (!isMessage<PreviewMessage>(data)) return
      if (data.type === 'ready') setSections(new Set(data.sections))
      else if (data.type === 'size') setShown({section: data.section, height: data.height})
    }
    const connect = () => post({type: 'connect'})
    window.addEventListener('message', onMessage)
    frame.addEventListener('load', connect)
    return () => {
      window.removeEventListener('message', onMessage)
      frame.removeEventListener('load', connect)
    }
  }, [frame, origin, post])

  const show = useCallback(
    (section: string | null) => {
      if (section === null) setShown(null)
      post({type: 'show', section})
    },
    [post],
  )

  return {attach: setFrame, sections, shown, show}
}
