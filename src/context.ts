import {createContext} from 'react'
import type {GeneralPreviewLayoutKey, RenderPreviewCallback} from 'sanity'

/** The array input's `renderPreview`, which the functions slot doesn't receive. */
export const RenderPreviewContext = createContext<RenderPreviewCallback | null>(null)

/** The preview layout the array input chose for its items, which don't know how many there are. */
export const ItemLayoutContext = createContext<GeneralPreviewLayoutKey>('default')
