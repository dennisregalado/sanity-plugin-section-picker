import type {ComponentType, ReactNode} from 'react'

/**
 * Section types listed as one row that opens a nested list, e.g. every kind of hero under "Hero".
 * @public
 */
export interface SectionFamily {
  name: string
  title: string
  /** Defaults to the first member's icon. */
  icon?: ComponentType | ReactNode
  /** Member type names, in the order the nested list shows them. */
  of: string[]
}

/**
 * The document whose array holds the samples the picker previews and inserts.
 * @public
 */
export interface SectionLibraryOptions {
  /** The library's document type; the first document of this type is used, draft first. */
  type: string
  /** Its array field of samples. */
  field: string
}

/** @public */
export interface SectionPickerOptions {
  /**
   * Array types that get the picker, by schema type name (e.g. `['sections']`). A field whose type
   * is, or extends, one of these uses it.
   */
  types: string[]
  /**
   * The site page that renders the samples (see `connectSectionPreview` in
   * `sanity-plugin-section-picker/preview`). A relative URL resolves against the Studio's origin.
   */
  previewUrl: string
  /**
   * Where the samples come from. Each sample is a variant of its type: previewed by its `_key` and
   * inserted as a copy. Without a library, the page renders one sample per type, previewed by type
   * name, and inserting creates an empty item.
   */
  library?: SectionLibraryOptions
  /** Types grouped under one row each, which opens a nested list of their variants. */
  families?: SectionFamily[]
  /**
   * The viewport the samples render at before they're scaled into the picker. The height is the
   * frame's height until a sample reports its own, so `vh` units stay meaningful.
   * @defaultValue `{width: 1280, height: 800}`
   */
  viewport?: {width: number; height: number}
}

export interface ResolvedOptions {
  types: string[]
  previewUrl: string
  library: SectionLibraryOptions | null
  families: SectionFamily[]
  viewport: {width: number; height: number}
}
