import {useCallback, useMemo, useState} from 'react'
import {
  type ArrayOfObjectsInputProps,
  type ArraySchemaType,
  definePlugin,
  type InputProps,
  type ItemProps,
  type ObjectItemProps,
  type ObjectSchemaType,
  type RenderPreviewCallbackProps,
  type SchemaType,
} from 'sanity'

import {RenderPreviewContext} from './context'
import {SectionPickerProvider, useSectionPicker} from './SectionPicker'
import {SectionPickerFunctions} from './SectionPickerFunctions'
import type {ResolvedOptions, SectionPickerOptions} from './types'
import {hasHiddenField, VisibilityToggle} from './VisibilityToggle'

function isPickerArray(schemaType: SchemaType, types: string[]): boolean {
  if (schemaType.jsonType !== 'array') return false
  for (let type: SchemaType | undefined = schemaType; type; type = type.type) {
    if (types.includes(type.name)) return true
  }
  return false
}

type InsertEvent = Parameters<ObjectItemProps['onInsert']>[0]

/**
 * The only type an item's menu sees. With a single type, Sanity's "Add item before" and "Add item
 * after" insert it right away instead of opening the insert menu; that insert opens the picker.
 */
const PICK = 'sanity-plugin-section-picker.pick'
const PICK_TYPE = {
  name: PICK,
  title: 'Section',
  jsonType: 'object',
  fields: [],
} as unknown as ObjectSchemaType

/**
 * An array item's own row. It uses Sanity's compact preview: sections and references both draw
 * their row with `inputProps.renderPreview`, and the fields inside an item keep their own. Its
 * menu's "Add item before" and "Add item after" open the picker at the row. Items whose type
 * declares a boolean `hidden` field get an eye button to hide them.
 */
function SectionPickerItem(props: ObjectItemProps) {
  const {inputProps, parentSchemaType, onInsert, inputId} = props
  const {renderPreview} = inputProps
  const picker = useSectionPicker()
  const hasPicker = picker !== null
  const [row, setRow] = useState<HTMLDivElement | null>(null)

  const renderCompactPreview = useCallback(
    (previewProps: RenderPreviewCallbackProps) =>
      renderPreview(
        previewProps.layout === 'default' ? {...previewProps, layout: 'compact'} : previewProps,
      ),
    [renderPreview],
  )

  const menuSchemaType = useMemo<ArraySchemaType>(
    () => (hasPicker ? {...parentSchemaType, of: [PICK_TYPE]} : parentSchemaType),
    [hasPicker, parentSchemaType],
  )

  const handleInsert = useCallback(
    (event: InsertEvent) => {
      if (event.items.length !== 1 || event.items[0]._type !== PICK) {
        // Duplicate, and inserts that don't come from the menu, go through as they are.
        onInsert(event)
        return
      }
      const menuButton = () => document.getElementById(`${inputId}-menuButton`)
      const referenceElement = row ?? menuButton()
      if (!picker || !referenceElement) return
      picker.open({
        referenceElement,
        placement: event.position === 'before' ? 'top' : 'bottom',
        onPick: (item) => onInsert({...event, items: [item]}),
        returnFocus: () => menuButton()?.focus(),
      })
    },
    [onInsert, inputId, row, picker],
  )

  const rendered = props.renderDefault({
    ...props,
    parentSchemaType: menuSchemaType,
    onInsert: handleInsert,
    inputProps: {...inputProps, renderPreview: renderCompactPreview},
  })
  return (
    <div ref={setRow}>
      {hasHiddenField(props.schemaType) ? (
        <VisibilityToggle item={props}>{rendered}</VisibilityToggle>
      ) : (
        rendered
      )}
    </div>
  )
}

/**
 * Replaces the "Add item" button of the configured array types with the section picker, and shows
 * their items with Sanity's compact previews. The rest of the array input (its items, ordering and
 * item menus) stays Sanity's own.
 *
 * @public
 */
export const sectionPicker = definePlugin<SectionPickerOptions>((options) => {
  const resolved: ResolvedOptions = {
    types: options.types,
    previewUrl: options.previewUrl,
    library: options.library ?? null,
    families: options.families ?? [],
    viewport: options.viewport ?? {width: 1280, height: 800},
  }

  function SectionPickerInput(props: ArrayOfObjectsInputProps) {
    return (
      <RenderPreviewContext.Provider value={props.renderPreview}>
        <SectionPickerProvider schemaType={props.schemaType} options={resolved}>
          {props.renderDefault({...props, arrayFunctions: SectionPickerFunctions})}
        </SectionPickerProvider>
      </RenderPreviewContext.Provider>
    )
  }

  return {
    name: 'sanity-plugin-section-picker',
    form: {
      components: {
        input: (props: InputProps) =>
          isPickerArray(props.schemaType, resolved.types) ? (
            <SectionPickerInput {...(props as ArrayOfObjectsInputProps)} />
          ) : (
            props.renderDefault(props)
          ),
        item: (props: ItemProps) =>
          isPickerArray(props.parentSchemaType, resolved.types) ? (
            <SectionPickerItem {...(props as ObjectItemProps)} />
          ) : (
            props.renderDefault(props)
          ),
      },
    },
  }
})
