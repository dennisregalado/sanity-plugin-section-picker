import {AddIcon} from '@sanity/icons/Add'
import {Button, Flex, Grid, useClickOutsideEvent, useGlobalKeyDown} from '@sanity/ui'
import {Popover} from '@sanity/ui/popover'
import {type JSX, useCallback, useMemo, useRef, useState} from 'react'
import type {ArrayInputFunctionsProps, ArraySchemaType, ObjectItem} from 'sanity'
import {useTranslation} from 'sanity/i18n'

import {buildEntries, copySample, type Variant} from './entries'
import {SectionPickerMenu} from './SectionPickerMenu'
import {SectionPreview} from './SectionPreview'
import type {ResolvedOptions} from './types'
import {useSectionLibrary} from './useSectionLibrary'

/** The picker's size, like Shopify's: room for the list and a readable preview. */
const WIDTH = 640
const HEIGHT = 560
const MENU_WIDTH = 240

export type SectionPickerFunctionsProps = ArrayInputFunctionsProps<ObjectItem, ArraySchemaType> & {
  options: ResolvedOptions
}

/**
 * The array's "Add item…" button, opening the section picker instead of Sanity's insert menu.
 * Items are appended exactly as the native button does: a library sample as a copy, otherwise an
 * empty item of the chosen type.
 */
export function SectionPickerFunctions(props: SectionPickerFunctionsProps): JSX.Element | null {
  const {schemaType, readOnly, children, onValueCreate, onItemAppend, options} = props
  const {t} = useTranslation()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<Variant | null>(null)
  const [grid, setGrid] = useState<HTMLDivElement | null>(null)
  const [button, setButton] = useState<HTMLButtonElement | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)

  const library = useSectionLibrary(options.library, open)
  const entries = useMemo(
    () => (library === undefined ? null : buildEntries(schemaType.of, options.families, library)),
    [library, schemaType.of, options.families],
  )
  // Until a row is hovered or focused, the first one is previewed.
  const shown = active ?? entries?.[0]?.variants[0] ?? null

  const close = useCallback(() => {
    setOpen(false)
    setActive(null)
  }, [])
  useClickOutsideEvent(close, () => [popoverRef.current, button])
  useGlobalKeyDown(
    useCallback(
      (event: KeyboardEvent) => {
        if (event.key === 'Escape' && open) {
          close()
          button?.focus()
        }
      },
      [open, close, button],
    ),
  )

  const insert = useCallback(
    (variant: Variant) => {
      onItemAppend(
        variant.sample
          ? (copySample(variant.sample) as ObjectItem)
          : onValueCreate(variant.type as ArraySchemaType),
      )
      close()
    },
    [onItemAppend, onValueCreate, close],
  )

  if (schemaType.options?.disableActions?.includes('add')) return null

  return (
    <Grid
      ref={setGrid}
      gap={1}
      style={{gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))'}}
    >
      <Button
        ref={setButton}
        icon={AddIcon}
        mode="ghost"
        padding={3}
        text={t('inputs.array.action.add-item-select-type')}
        disabled={readOnly}
        selected={open}
        onClick={() => (open ? close() : setOpen(true))}
      />
      {open && (
        <Popover
          ref={popoverRef}
          open
          portal
          constrainSize
          overflow="hidden"
          placement="bottom"
          fallbackPlacements={['top']}
          referenceBoundary={grid}
          referenceElement={button}
          content={
            <Flex style={{width: WIDTH, height: HEIGHT, maxWidth: '100%', maxHeight: '100%'}}>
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
      )}
      {children}
    </Grid>
  )
}
