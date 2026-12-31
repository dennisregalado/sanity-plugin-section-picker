import {useCallback} from 'react'
import {
  type ArrayInputFunctionsProps,
  type ArrayOfObjectsInputProps,
  type ArraySchemaType,
  definePlugin,
  type InputProps,
  type ItemProps,
  type ObjectItem,
  type ObjectItemProps,
  type RenderPreviewCallbackProps,
  type SchemaType,
} from 'sanity'

import {RenderPreviewContext} from './context'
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

/**
 * Shows an array item's own row with Sanity's compact preview. Sections and references both draw
 * their row with `inputProps.renderPreview`; the fields inside an item keep their own. Items whose
 * type declares a boolean `hidden` field get an eye button to hide them.
 */
function SectionPickerItem(props: ObjectItemProps) {
  const {inputProps} = props
  const {renderPreview} = inputProps
  const renderCompactPreview = useCallback(
    (previewProps: RenderPreviewCallbackProps) =>
      renderPreview(
        previewProps.layout === 'default' ? {...previewProps, layout: 'compact'} : previewProps,
      ),
    [renderPreview],
  )
  const row = props.renderDefault({
    ...props,
    inputProps: {...inputProps, renderPreview: renderCompactPreview},
  })
  return hasHiddenField(props.schemaType) ? (
    <VisibilityToggle item={props}>{row}</VisibilityToggle>
  ) : (
    row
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

  function ArrayFunctions(props: ArrayInputFunctionsProps<ObjectItem, ArraySchemaType>) {
    return <SectionPickerFunctions {...props} options={resolved} />
  }

  function SectionPickerInput(props: ArrayOfObjectsInputProps) {
    return (
      <RenderPreviewContext.Provider value={props.renderPreview}>
        {props.renderDefault({...props, arrayFunctions: ArrayFunctions})}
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
