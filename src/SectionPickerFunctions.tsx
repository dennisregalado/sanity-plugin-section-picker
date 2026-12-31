import {AddIcon} from '@sanity/icons/Add'
import {Button, Grid} from '@sanity/ui'
import {type JSX, useState} from 'react'
import type {ArrayInputFunctionsProps, ArraySchemaType, ObjectItem} from 'sanity'
import {useTranslation} from 'sanity/i18n'

import {useSectionPicker} from './SectionPicker'

/**
 * The array's "Add item…" button, opening the section picker instead of Sanity's insert menu.
 * Items are appended exactly as the native button does: a library sample as a copy, otherwise an
 * empty item of the chosen type.
 */
export function SectionPickerFunctions(
  props: ArrayInputFunctionsProps<ObjectItem, ArraySchemaType>,
): JSX.Element | null {
  const {schemaType, readOnly, children, onItemAppend} = props
  const {t} = useTranslation()
  const picker = useSectionPicker()
  const [grid, setGrid] = useState<HTMLDivElement | null>(null)
  const [button, setButton] = useState<HTMLButtonElement | null>(null)

  if (schemaType.options?.disableActions?.includes('add')) return null

  const open = picker?.request?.referenceElement === button && button !== null
  const toggle = () => {
    if (!picker || !button) return
    if (open) {
      picker.close()
      return
    }
    picker.open({
      referenceElement: button,
      referenceBoundary: grid,
      ignoreElement: button,
      placement: 'bottom',
      onPick: onItemAppend,
      returnFocus: () => button.focus(),
    })
  }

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
        onClick={toggle}
      />
      {children}
    </Grid>
  )
}
