import {EyeClosedIcon} from '@sanity/icons/EyeClosed'
import {EyeOpenIcon} from '@sanity/icons/EyeOpen'
import {Box, Button, Text} from '@sanity/ui'
import {Tooltip} from '@sanity/ui/tooltip'
import {
  type CSSProperties,
  type JSX,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useState,
} from 'react'
import {type ObjectItemProps, type SchemaType, set, unset} from 'sanity'

/** The boolean field an item type declares to get the toggle. */
export const HIDDEN_FIELD = 'hidden'

/** Whether items of this type get the toggle: object types that declare a boolean `hidden` field. */
export function hasHiddenField(schemaType: SchemaType): boolean {
  if (schemaType.jsonType !== 'object') return false
  const field = schemaType.fields.find((member) => member.name === HIDDEN_FIELD)
  return field?.type.jsonType === 'boolean'
}

const ROOT = 'data-section-picker-visibility'
const TOGGLE = 'data-section-picker-visibility-toggle'

// The toggle shows while the row is hovered or focused, and stays shown on a hidden item, which is
// dimmed until it's hovered. Same timing as the row's own hover border.
// The row is isolated because Sanity's change bar, inside it, takes `z-index: 10` on hover: without
// it the row would jump over the toggle whenever it's hovered, hiding it and taking its clicks.
// The toggle is beside Sanity's row, not in it, so the row's card (the one around the preview) keeps
// its hover border here while the toggle is hovered. At rest the toggle shows the preview's colour.
const CSS = `
[${ROOT}] > [${TOGGLE}] { opacity: 0; transition: opacity 50ms linear; }
[${ROOT}]:not([data-read-only]):hover > [${TOGGLE}],
[${ROOT}]:not([data-read-only]):focus-within > [${TOGGLE}],
[${ROOT}][data-hidden] > [${TOGGLE}] { opacity: 1; }
[${ROOT}] > :first-child { isolation: isolate; transition: opacity 50ms linear; }
[${ROOT}][data-hidden]:not(:hover) > :first-child { opacity: 0.55; }
[${ROOT}]:has(> [${TOGGLE}]:hover) > :first-child div[data-ui='Card'][aria-selected='false']:has(button[data-ui='Card']) {
  border-color: var(--card-shadow-umbra-color);
}
[${ROOT}] > [${TOGGLE}] button:not(:hover) { background-color: transparent; }
`

/** Where the toggle sits: centred on the item's preview, just inside its right edge. */
interface Placement {
  top: number
  height: number
  right: number
}

const GAP = 4
// Used until the row is measured, and if the preview can't be found: clear of the item menu.
const FALLBACK: Placement = {top: 0, height: 0, right: 42}

/**
 * The row's preview: the button Sanity draws it in, between the drag handle and the item's
 * presence, validation and menu.
 */
function findPreview(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('button[data-ui="Card"]')
}

function usePlacement(root: HTMLElement | null): Placement {
  const [placement, setPlacement] = useState<Placement>(FALLBACK)
  useLayoutEffect(() => {
    if (!root) return undefined
    const measure = () => {
      const preview = findPreview(root)
      if (!preview) return
      const outer = root.getBoundingClientRect()
      const inner = preview.getBoundingClientRect()
      const next = {
        top: inner.top - outer.top,
        height: inner.height,
        right: outer.right - inner.right + GAP,
      }
      setPlacement((current) =>
        current.top === next.top && current.height === next.height && current.right === next.right
          ? current
          : next,
      )
    }
    measure()
    // Presence avatars and validation icons come and go beside the preview and move its edge.
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    const preview = findPreview(root)
    if (preview) observer.observe(preview)
    return () => observer.disconnect()
  }, [root])
  return placement
}

/**
 * Wraps an array item's row with an eye button that hides the item from the site, as Shopify's
 * theme editor does: it writes `hidden: true` on the item, and removes it to show the item again.
 */
export function VisibilityToggle(props: {item: ObjectItemProps; children: ReactNode}): JSX.Element {
  const {item, children} = props
  const {readOnly} = item
  const {onChange} = item.inputProps
  const hidden = (item.value as Record<string, unknown>)[HIDDEN_FIELD] === true
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  const placement = usePlacement(root)

  const toggle = useCallback(() => {
    onChange(hidden ? unset([HIDDEN_FIELD]) : set(true, [HIDDEN_FIELD]))
  }, [onChange, hidden])

  const label = hidden ? 'Show section' : 'Hide section'
  const style: CSSProperties = {
    position: 'absolute',
    zIndex: 1,
    right: placement.right,
    ...(placement.height ? {top: placement.top, height: placement.height} : {top: 0, bottom: 0}),
    display: 'flex',
    alignItems: 'center',
  }

  return (
    <div
      ref={setRoot}
      {...{[ROOT]: ''}}
      data-hidden={hidden ? '' : undefined}
      data-read-only={readOnly ? '' : undefined}
      style={{position: 'relative'}}
    >
      <style href="sanity-plugin-section-picker-visibility" precedence="default">
        {CSS}
      </style>
      {children}
      {(hidden || !readOnly) && (
        <Box {...{[TOGGLE]: ''}} style={style}>
          <Tooltip
            content={<Text size={1}>{label}</Text>}
            padding={2}
            placement="bottom"
            fallbackPlacements={['right', 'left']}
            animate
            portal
          >
            <Button
              aria-label={label}
              aria-pressed={hidden}
              disabled={readOnly}
              icon={hidden ? EyeClosedIcon : EyeOpenIcon}
              mode="bleed"
              padding={2}
              onClick={toggle}
            />
          </Tooltip>
        </Box>
      )}
    </div>
  )
}
