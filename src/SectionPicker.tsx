import {
  BoundaryElementProvider,
  Flex,
  PortalProvider,
  useClickOutsideEvent,
  useGlobalKeyDown,
} from '@sanity/ui'
import {Popover} from '@sanity/ui/popover'
import {
  createContext,
  type JSX,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react'
import type {ArraySchemaType, ObjectItem} from 'sanity'

import {buildEntries, createItem, type Sample, type Variant} from './entries'
import {SectionPickerMenu} from './SectionPickerMenu'
import {SectionPreview} from './SectionPreview'
import type {ResolvedOptions} from './types'
import {useSectionLibrary} from './useSectionLibrary'

/** The picker's size, like Shopify's: room for the list and a readable preview. */
const HEIGHT = 560
const MENU_WIDTH = 240

/** Where the picker opens, and what picking does. */
export interface PickerRequest {
  /** The element the picker opens against. */
  referenceElement: HTMLElement
  /** Kept inside the picker's reach, e.g. the field's button row. */
  referenceBoundary?: HTMLElement | null
  /** Clicks on it don't count as outside the picker, e.g. the button that toggles it. */
  ignoreElement?: HTMLElement | null
  placement: 'top' | 'bottom'
  /** Inserts the picked item where the picker was opened. */
  onPick: (item: ObjectItem) => void
  /** Gets focus back when the picker is dismissed. */
  returnFocus: () => void
}

interface SectionPickerApi {
  request: PickerRequest | null
  open: (request: PickerRequest) => void
  close: () => void
}

const SectionPickerContext = createContext<SectionPickerApi | null>(null)

/** Opens the field's picker: from its "Add item" button, or from an item's "Add item before/after". */
export function useSectionPicker(): SectionPickerApi | null {
  return useContext(SectionPickerContext)
}

/**
 * One picker for the whole field. Its "Add item" button and each item's "Add item before/after"
 * open it at their own place, and the section library loads once for all of them.
 */
export function SectionPickerProvider(props: {
  schemaType: ArraySchemaType
  options: ResolvedOptions
  children: ReactNode
}): JSX.Element {
  const {schemaType, options, children} = props
  const [request, setRequest] = useState<PickerRequest | null>(null)
  const library = useSectionLibrary(options.library, request !== null)
  const close = useCallback(() => setRequest(null), [])
  const api = useMemo(() => ({request, open: setRequest, close}), [request, close])

  return (
    <SectionPickerContext.Provider value={api}>
      {children}
      {request && (
        <SectionPickerPopover
          schemaType={schemaType}
          options={options}
          library={library}
          request={request}
          onClose={close}
        />
      )}
    </SectionPickerContext.Provider>
  )
}

function SectionPickerPopover(props: {
  schemaType: ArraySchemaType
  options: ResolvedOptions
  library: Sample[] | null | undefined
  request: PickerRequest
  onClose: () => void
}): JSX.Element {
  const {schemaType, options, library, request, onClose} = props
  const [active, setActive] = useState<Variant | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)

  const entries = useMemo(
    () => (library === undefined ? null : buildEntries(schemaType.of, options.families, library)),
    [library, schemaType.of, options.families],
  )
  // Until a row is hovered or focused, the first one is previewed.
  const shown = active ?? entries?.[0]?.variants[0] ?? null

  useClickOutsideEvent(onClose, () => [popoverRef.current, request.ignoreElement ?? null])
  useGlobalKeyDown(
    useCallback(
      (event: KeyboardEvent) => {
        if (event.key !== 'Escape') return
        onClose()
        request.returnFocus()
      },
      [onClose, request],
    ),
  )

  const insert = useCallback(
    (variant: Variant) => {
      request.onPick(createItem(variant) as ObjectItem)
      onClose()
    },
    [request, onClose],
  )

  return (
    // Render into the body and size against the window, not the document pane: a narrow pane
    // (Presentation, split panes) clips its own portal and would squeeze the preview. Sanity
    // documents this body-level escape for custom inputs.
    <BoundaryElementProvider element={document.body}>
      <PortalProvider element={document.body}>
        <Popover
          ref={popoverRef}
          open
          portal
          constrainSize
          overflow="hidden"
          // The theme's second container width (640px); constrainSize narrows it to the window.
          width={1}
          placement={request.placement}
          fallbackPlacements={
            request.placement === 'top' ? ['bottom', 'left', 'right'] : ['top', 'left', 'right']
          }
          referenceBoundary={request.referenceBoundary ?? undefined}
          referenceElement={request.referenceElement}
          content={
            <Flex style={{width: '100%', height: HEIGHT, maxHeight: '100%'}}>
              <Flex
                direction="column"
                style={{
                  width: MENU_WIDTH,
                  flex: 'none',
                  borderRight: '1px solid var(--card-border-color)',
                }}
              >
                <SectionPickerMenu
                  entries={entries}
                  insertMenu={schemaType.options?.insertMenu}
                  onActivate={setActive}
                  onSelect={insert}
                />
              </Flex>
              <Flex direction="column" flex={1}>
                <SectionPreview
                  options={options}
                  section={shown?.preview ?? null}
                  onSelect={() => shown && insert(shown)}
                />
              </Flex>
            </Flex>
          }
        />
      </PortalProvider>
    </BoundaryElementProvider>
  )
}
