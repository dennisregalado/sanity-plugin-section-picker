import {useCallback, useContext} from 'react'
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
  useFormValue,
} from 'sanity'

import {ItemLayoutContext, RenderPreviewContext} from './context'
import {getPreviewLayout} from './previewLayout'
import {SectionPickerFunctions} from './SectionPickerFunctions'
import type {ResolvedOptions, SectionPickerOptions} from './types'

function isPickerArray(schemaType: SchemaType, types: string[]): boolean {
  if (schemaType.jsonType !== 'array') return false
  for (let type: SchemaType | undefined = schemaType; type; type = type.type) {
    if (types.includes(type.name)) return true
  }
  return false
}

/**
 * Shows an array item's own row in the array's layout. Sections and references both draw their row
 * with `inputProps.renderPreview`; the fields inside an item keep their own.
 */
function SectionPickerItem(props: ObjectItemProps) {
  const {inputProps} = props
  const {renderPreview} = inputProps
  const layout = useContext(ItemLayoutContext)
  const renderItemPreview = useCallback(
    (previewProps: RenderPreviewCallbackProps) =>
      renderPreview(previewProps.layout === 'default' ? {...previewProps, layout} : previewProps),
    [renderPreview, layout],
  )
  return props.renderDefault({
    ...props,
    inputProps: {...inputProps, renderPreview: renderItemPreview},
  })
}

/**
 * Replaces the "Add item" button of the configured array types with the section picker, and shows
 * their items with Sanity's compact previews once there are four or more, except in the section
 * library. The rest of the array input (its items, ordering and item menus) stays Sanity's own.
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
    const {renderPreview, value} = props
    // The library's rows keep their subtitles: that's what tells samples of one type apart.
    const inLibrary = useFormValue(['_type']) === resolved.library?.type
    const layout = inLibrary ? 'default' : getPreviewLayout(value?.length ?? 0)

    return (
      <RenderPreviewContext.Provider value={renderPreview}>
        <ItemLayoutContext.Provider value={layout}>
          {props.renderDefault({...props, arrayFunctions: ArrayFunctions})}
        </ItemLayoutContext.Provider>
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
