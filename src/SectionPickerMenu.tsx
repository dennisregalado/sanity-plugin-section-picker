import {ChevronLeftIcon} from '@sanity/icons/ChevronLeft'
import {ChevronRightIcon} from '@sanity/icons/ChevronRight'
import {SearchIcon} from '@sanity/icons/Search'
import {Box, Button, Flex, Spinner, Tab, TabList, Text, TextInput} from '@sanity/ui'
import {Menu, MenuItem} from '@sanity/ui/menu'
import {
  type ComponentType,
  type JSX,
  type KeyboardEvent,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react'
import type {InsertMenuOptions} from 'sanity'
import {useTranslation} from 'sanity/i18n'

import {RenderPreviewContext} from './context'
import {type Entry, typeIcon, typeTitle, type Variant} from './entries'

const ALL_ITEMS = 'all-items'

type Rows = {kind: 'entries'; entries: Entry[]} | {kind: 'variants'; variants: Variant[]}

function rowsFor(entries: Entry[], query: string, opened: Entry | null): Rows {
  const search = query.trim().toLowerCase()
  if (search) {
    // Searching lists the matching variants directly, nested or not.
    const variants = entries.flatMap((entry) =>
      entry.variants.filter(
        (variant) =>
          entry.title.toLowerCase().includes(search) ||
          typeTitle(variant.type).toLowerCase().includes(search),
      ),
    )
    return {kind: 'variants', variants}
  }
  if (opened) return {kind: 'variants', variants: opened.variants}
  return {kind: 'entries', entries}
}

function firstVariant(rows: Rows): Variant | null {
  return (rows.kind === 'entries' ? rows.entries[0]?.variants[0] : rows.variants[0]) ?? null
}

export interface SectionPickerMenuProps {
  /** `null` while the section library loads. */
  entries: Entry[] | null
  insertMenu: InsertMenuOptions | undefined
  onActivate: (variant: Variant | null) => void
  onSelect: (variant: Variant) => void
}

/**
 * The picker's left column, mirroring Sanity's insert menu: search, the array's `insertMenu`
 * groups as tabs, and each type with its schema title and icon. A row with several variants (a
 * family, or a type with several library samples) opens a nested list of them, each shown as its
 * array item would be. Hovering or focusing a row previews it.
 */
export function SectionPickerMenu({
  entries,
  insertMenu,
  onActivate,
  onSelect,
}: SectionPickerMenuProps): JSX.Element {
  const {t} = useTranslation()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState(ALL_ITEMS)
  const [openedKey, setOpenedKey] = useState<string | null>(null)
  const list = useRef<HTMLDivElement | null>(null)
  /** The row to focus when going back from its nested list. */
  const returnTo = useRef<string | null>(null)

  const groups = useMemo(() => insertMenu?.groups ?? [], [insertMenu])
  const typeCount = entries?.reduce((count, entry) => count + entry.types.length, 0)
  const showFilter =
    insertMenu?.filter === undefined || insertMenu.filter === 'auto'
      ? typeCount === undefined || typeCount > 5
      : insertMenu.filter
  const showIcons = insertMenu?.showIcons ?? true

  const filterGroup = (nextGroup: string): Entry[] => {
    const selected = groups.find((entry) => entry.name === nextGroup)
    return (entries ?? []).filter(
      (entry) => !selected || entry.types.some((name) => selected.of?.includes(name)),
    )
  }
  const inGroup = filterGroup(group)
  const opened = inGroup.find((entry) => entry.key === openedKey) ?? null
  const rows = rowsFor(inGroup, query, opened)

  // Searching or switching tabs closes any nested list and previews the first match.
  const change = (nextQuery: string, nextGroup: string) => {
    setQuery(nextQuery)
    setGroup(nextGroup)
    setOpenedKey(null)
    onActivate(firstVariant(rowsFor(filterGroup(nextGroup), nextQuery, null)))
  }

  const open = (entry: Entry) => {
    setOpenedKey(entry.key)
    onActivate(entry.variants[0] ?? null)
  }
  const back = () => {
    returnTo.current = openedKey
    setOpenedKey(null)
  }
  const choose = (entry: Entry) => {
    if (entry.variants.length > 1) open(entry)
    else if (entry.variants[0]) onSelect(entry.variants[0])
  }

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      list.current?.querySelector<HTMLElement>('[data-ui="MenuItem"]')?.focus()
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (rows.kind === 'entries' && rows.entries[0]) choose(rows.entries[0])
      else if (rows.kind === 'variants' && rows.variants[0]) onSelect(rows.variants[0])
    }
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Escape leaves a nested list before it closes the picker.
    if (event.key === 'Escape' && opened && !query) {
      event.stopPropagation()
      back()
    }
  }

  let listContent: JSX.Element
  if (entries === null) {
    listContent = (
      <Flex justify="center" padding={4}>
        <Spinner muted />
      </Flex>
    )
  } else if ((rows.kind === 'entries' ? rows.entries : rows.variants).length === 0) {
    listContent = (
      <Box padding={3}>
        <Text muted size={1}>
          {t('inputs.array.insert-menu.search.no-results')}
        </Text>
      </Box>
    )
  } else if (rows.kind === 'entries') {
    listContent = (
      <Menu padding={1}>
        {rows.entries.map((entry) => {
          const nested = entry.variants.length > 1
          return (
            <MenuItem
              key={entry.key}
              ref={(element: HTMLButtonElement | null) => {
                if (element && returnTo.current === entry.key) {
                  returnTo.current = null
                  element.focus()
                }
              }}
              icon={showIcons ? (entry.icon as ComponentType) : undefined}
              iconRight={nested ? ChevronRightIcon : undefined}
              text={entry.title}
              onClick={() => choose(entry)}
              onFocus={() => onActivate(entry.variants[0] ?? null)}
              onMouseEnter={() => onActivate(entry.variants[0] ?? null)}
              onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
                if (event.key === 'ArrowRight' && nested) open(entry)
              }}
            />
          )
        })}
      </Menu>
    )
  } else {
    listContent = (
      <Menu key={opened?.key ?? 'search'} padding={1} shouldFocus={query ? null : 'first'}>
        {rows.variants.map((variant) => (
          <VariantItem
            key={variant.key}
            variant={variant}
            showIcon={showIcons}
            onActivate={onActivate}
            onSelect={onSelect}
            onBack={opened && !query ? back : undefined}
          />
        ))}
      </Menu>
    )
  }

  return (
    <Flex direction="column" height="fill" onKeyDown={onKeyDown}>
      {(showFilter || groups.length > 0) && (
        <Box
          paddingBottom={1}
          style={{flex: 'none', borderBottom: '1px solid var(--card-border-color)'}}
        >
          {showFilter && (
            <Box paddingTop={1} paddingX={1}>
              <TextInput
                autoFocus
                border={false}
                fontSize={1}
                icon={SearchIcon}
                placeholder={t('inputs.array.insert-menu.search.placeholder')}
                value={query}
                onChange={(event) => change(event.currentTarget.value, group)}
                onKeyDown={onSearchKeyDown}
              />
            </Box>
          )}
          {groups.length > 0 && (
            <Box paddingTop={1} paddingX={1}>
              <TabList gap={1}>
                {[
                  {name: ALL_ITEMS, title: t('inputs.array.insert-menu.filter.all-items')},
                  ...groups,
                ].map((entry) => (
                  <Tab
                    key={entry.name}
                    id={`section-picker-${entry.name}-tab`}
                    aria-controls="section-picker-list"
                    label={entry.title ?? entry.name}
                    selected={group === entry.name}
                    onClick={() => change(query, entry.name)}
                  />
                ))}
              </TabList>
            </Box>
          )}
        </Box>
      )}

      {opened && !query && (
        <Box padding={1} style={{flex: 'none', borderBottom: '1px solid var(--card-border-color)'}}>
          <Button
            mode="bleed"
            icon={ChevronLeftIcon}
            text={opened.title}
            fontSize={1}
            padding={3}
            justify="flex-start"
            width="fill"
            onClick={back}
          />
        </Box>
      )}

      <Box ref={list} id="section-picker-list" flex={1} overflow="auto">
        {listContent}
      </Box>
    </Flex>
  )
}

interface VariantItemProps {
  variant: Variant
  showIcon: boolean
  onActivate: (variant: Variant) => void
  onSelect: (variant: Variant) => void
  onBack: (() => void) | undefined
}

/** A variant, shown as its array item would be; one without a sample shows its type. */
function VariantItem({
  variant,
  showIcon,
  onActivate,
  onSelect,
  onBack,
}: VariantItemProps): JSX.Element {
  const renderPreview = useContext(RenderPreviewContext)
  const preview = variant.sample && renderPreview
  return (
    <MenuItem
      icon={preview || !showIcon ? undefined : (typeIcon(variant.type) as ComponentType)}
      text={preview ? undefined : typeTitle(variant.type)}
      padding={preview ? 1 : undefined}
      onClick={() => onSelect(variant)}
      onFocus={() => onActivate(variant)}
      onMouseEnter={() => onActivate(variant)}
      onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.key === 'ArrowLeft' && onBack) onBack()
      }}
    >
      {preview
        ? renderPreview({schemaType: variant.type, value: variant.sample, layout: 'default'})
        : undefined}
    </MenuItem>
  )
}
