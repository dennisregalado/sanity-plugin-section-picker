import {createContext} from 'react'
import type {RenderPreviewCallback} from 'sanity'

/** The array input's `renderPreview`, which the functions slot doesn't receive. */
export const RenderPreviewContext = createContext<RenderPreviewCallback | null>(null)
