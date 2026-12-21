import {AddIcon} from '@sanity/icons/Add'
import {Button, Flex, Grid, useClickOutsideEvent, useGlobalKeyDown} from '@sanity/ui'
import {Popover} from '@sanity/ui/popover'
import {type JSX, useCallback, useRef, useState} from 'react'
import type {ArrayInputFunctionsProps, ArraySchemaType, ObjectItem, SchemaType} from 'sanity'
import {useTranslation} from 'sanity/i18n'

import {SectionPickerMenu} from './SectionPickerMenu'
import {SectionPreview} from './SectionPreview'
import type {ResolvedOptions} from './types'

/** The picker's size, like Shopify's: room for the list and a readable preview. */
const WIDTH = 640
const HEIGHT = 560
const MENU_WIDTH = 240

export type SectionPickerFunctionsProps = ArrayInputFunctionsProps<ObjectItem, ArraySchemaType> & {
  options: ResolvedOptions
}

/**
 * The array's "Add item…" button, opening the section picker instead of Sanity's insert menu.
 * Items are created and appended exactly as the native button does.
 */
export function SectionPickerFunctions(props: SectionPickerFunctionsProps): JSX.Element | null {
  const {schemaType, readOnly, children, onValueCreate, onItemAppend, options} = props
  const {t} = useTranslation()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<SchemaType | null>(schemaType.of[0] ?? null)
  const [grid, setGrid] = useState<HTMLDivElement | null>(null)
  const [button, setButton] = useState<HTMLButtonElement | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)

  const close = useCallback(() => setOpen(false), [])
  useClickOutsideEvent(close, () => [popoverRef.current, button])
  useGlobalKeyDown(
    useCallback(
      (event: KeyboardEvent) => {
        if (event.key === 'Escape' && open) {
          setOpen(false)
          button?.focus()
        }
      },
      [open, button],
    ),
  )

  const insert = useCallback(
    (type: SchemaType) => {
      onItemAppend(onValueCreate(type as ArraySchemaType))
      setOpen(false)
    },
    [onItemAppend, onValueCreate],
  )
  const insertByName = useCallback(
    (name: string) => {
      const type = schemaType.of.find((entry) => entry.name === name)
      if (type) insert(type)
    },
    [schemaType.of, insert],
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
        onClick={() => setOpen((current) => !current)}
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
                  schemaTypes={schemaType.of}
                  insertMenu={schemaType.options?.insertMenu}
                  onActivate={setActive}
                  onSelect={insert}
                />
              </Flex>
              <Flex direction="column" flex={1}>
                <SectionPreview
                  options={options}
                  section={active?.name ?? null}
                  onSelect={insertByName}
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
