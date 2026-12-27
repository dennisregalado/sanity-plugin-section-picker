import {useCallback} from 'react'
import {
  type ArrayInputFunctionsProps,
  type ArrayOfObjectsInputProps,
  type ArraySchemaType,
  definePlugin,
  type InputProps,
  type ObjectItem,
  type RenderPreviewCallbackProps,
  type SchemaType,
  useFormValue,
} from 'sanity'

import {RenderPreviewContext} from './context'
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
    const renderItemPreview = useCallback(
      (previewProps: RenderPreviewCallbackProps) => {
        // Sanity hands this callback on to the fields inside each item; those keep their own layout.
        const key = (previewProps.value as Partial<ObjectItem> | undefined)?._key
        const isItem = key !== undefined && value?.some((item) => item._key === key)
        return renderPreview(
          isItem && previewProps.layout === 'default' ? {...previewProps, layout} : previewProps,
        )
      },
      [renderPreview, value, layout],
    )

    return (
      <RenderPreviewContext.Provider value={renderPreview}>
        {props.renderDefault({
          ...props,
          arrayFunctions: ArrayFunctions,
          renderPreview: renderItemPreview,
        })}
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
      },
    },
  }
})
