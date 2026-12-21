import {BlockElementIcon} from '@sanity/icons/BlockElement'
import {Card, Flex, Spinner, Text, useElementSize} from '@sanity/ui'
import {type JSX, useEffect, useState} from 'react'

import type {ResolvedOptions} from './types'
import {usePreviewFrame} from './usePreviewFrame'

/** A section taller than its viewport could keep growing the frame with `vh` units; stop there. */
const MAX_VIEWPORTS = 4

export interface SectionPreviewProps {
  options: ResolvedOptions
  /** The section type to preview, or `null` for none. */
  section: string | null
  onSelect: (section: string) => void
}

/**
 * The picker's right column: the site's preview page in one frame, rendered at the configured
 * viewport and scaled down to fit, showing one sample at a time.
 */
export function SectionPreview({options, section, onSelect}: SectionPreviewProps): JSX.Element {
  const {previewUrl, viewport} = options
  const {attach, sections, shown, show} = usePreviewFrame(previewUrl)
  const [stage, setStage] = useState<HTMLDivElement | null>(null)
  const stageSize = useElementSize(stage)

  const ready = sections !== null
  const available = section !== null && Boolean(sections?.has(section))
  useEffect(() => {
    if (ready) show(available ? section : null)
  }, [ready, available, section, show])

  // A sample that rendered nothing has no preview.
  const empty = shown?.section === section && shown.height === 0
  // Until the next sample reports its size, the last one stays up: no flash between items.
  const height = shown && shown.height > 0 ? shown.height : null
  const visible = available && !empty && height !== null
  const frameHeight = Math.min(
    Math.max(viewport.height, height ?? 0),
    viewport.height * MAX_VIEWPORTS,
  )
  const contentHeight = Math.min(height ?? viewport.height, frameHeight)
  const scale = stageSize
    ? Math.min(stageSize.content.width / viewport.width, stageSize.content.height / contentHeight)
    : 0

  return (
    <Card tone="transparent" height="fill" padding={4} style={{position: 'relative'}}>
      <Flex ref={setStage} align="center" justify="center" height="fill">
        <Card
          radius={2}
          shadow={1}
          overflow="hidden"
          onClick={visible ? () => onSelect(section!) : undefined}
          style={{
            position: 'relative',
            flex: 'none',
            width: viewport.width * scale,
            height: contentHeight * scale,
            cursor: visible ? 'pointer' : undefined,
            visibility: visible ? 'visible' : 'hidden',
          }}
        >
          <iframe
            ref={attach}
            src={previewUrl}
            title="Section preview"
            tabIndex={-1}
            inert
            sandbox="allow-scripts allow-same-origin"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: viewport.width,
              height: frameHeight,
              // The Studio caps replaced elements at their container's size; the frame must keep
              // its viewport size, and is scaled down instead.
              maxWidth: 'none',
              maxHeight: 'none',
              border: 0,
              transform: `scale(${scale})`,
              transformOrigin: '0 0',
              pointerEvents: 'none',
            }}
          />
        </Card>
      </Flex>

      {!visible && section !== null && (
        <Flex
          align="center"
          justify="center"
          gap={3}
          style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
        >
          {ready && (!available || empty) ? <NoPreview /> : <Spinner muted />}
        </Flex>
      )}
    </Card>
  )
}

function NoPreview(): JSX.Element {
  return (
    <>
      <Text muted size={1}>
        <BlockElementIcon />
      </Text>
      <Text muted size={1}>
        No preview available
      </Text>
    </>
  )
}
