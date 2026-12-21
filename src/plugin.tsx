import {
  type ArrayInputFunctionsProps,
  type ArrayOfObjectsInputProps,
  type ArraySchemaType,
  definePlugin,
  type InputProps,
  type ObjectItem,
  type SchemaType,
} from 'sanity'

import {RenderPreviewContext} from './context'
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
 * Replaces the "Add item" button of the configured array types with the section picker. The rest
 * of the array input (its items, previews, ordering and item menus) stays Sanity's own.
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
      },
    },
  }
})
