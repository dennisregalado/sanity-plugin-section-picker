import {SearchIcon} from '@sanity/icons/Search'
import {Box, Flex, Tab, TabList, Text, TextInput} from '@sanity/ui'
import {Menu, MenuItem} from '@sanity/ui/menu'
import {type ComponentType, type JSX, type ReactNode, useCallback, useMemo, useState} from 'react'
import type {InsertMenuOptions, SchemaType} from 'sanity'
import {useTranslation} from 'sanity/i18n'

const ALL_ITEMS = 'all-items'

function typeTitle(schemaType: SchemaType): string {
  return schemaType.title ?? schemaType.name
}

function typeIcon(schemaType: SchemaType): ComponentType | ReactNode | undefined {
  for (let type: SchemaType | undefined = schemaType; type; type = type.type) {
    if (type.icon) return type.icon
  }
  return undefined
}

export interface SectionPickerMenuProps {
  schemaTypes: SchemaType[]
  insertMenu: InsertMenuOptions | undefined
  onActivate: (schemaType: SchemaType | null) => void
  onSelect: (schemaType: SchemaType) => void
}

/**
 * The picker's left column, mirroring Sanity's insert menu: search, the array's `insertMenu`
 * groups as tabs, and each type with its schema title and icon. Hovering or focusing an item
 * previews it.
 */
export function SectionPickerMenu({
  schemaTypes,
  insertMenu,
  onActivate,
  onSelect,
}: SectionPickerMenuProps): JSX.Element {
  const {t} = useTranslation()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState(ALL_ITEMS)
  const showFilter =
    insertMenu?.filter === undefined || insertMenu.filter === 'auto'
      ? schemaTypes.length > 5
      : insertMenu.filter
  const showIcons = insertMenu?.showIcons ?? true
  const groups = useMemo(() => insertMenu?.groups ?? [], [insertMenu])

  const filter = useCallback(
    (nextQuery: string, nextGroup: string) => {
      const search = nextQuery.trim().toLowerCase()
      const selected = groups.find((entry) => entry.name === nextGroup)
      return schemaTypes.filter(
        (schemaType) =>
          (!selected || selected.of?.includes(schemaType.name)) &&
          typeTitle(schemaType).toLowerCase().includes(search),
      )
    },
    [schemaTypes, groups],
  )
  const filtered = useMemo(() => filter(query, group), [filter, query, group])

  // Searching or switching tabs previews the first match.
  const change = (nextQuery: string, nextGroup: string) => {
    setQuery(nextQuery)
    setGroup(nextGroup)
    onActivate(filter(nextQuery, nextGroup)[0] ?? null)
  }

  return (
    <Flex direction="column" height="fill">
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

      <Box id="section-picker-list" flex={1} overflow="auto">
        {filtered.length === 0 ? (
          <Box padding={3}>
            <Text muted size={1}>
              {t('inputs.array.insert-menu.search.no-results')}
            </Text>
          </Box>
        ) : (
          <Menu padding={1}>
            {filtered.map((schemaType) => (
              <MenuItem
                key={schemaType.name}
                icon={showIcons ? (typeIcon(schemaType) as ComponentType) : undefined}
                text={typeTitle(schemaType)}
                onClick={() => onSelect(schemaType)}
                onFocus={() => onActivate(schemaType)}
                onMouseEnter={() => onActivate(schemaType)}
              />
            ))}
          </Menu>
        )}
      </Box>
    </Flex>
  )
}
