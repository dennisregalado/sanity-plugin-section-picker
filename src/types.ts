/** @public */
export interface SectionPickerOptions {
  /**
   * Array types that get the picker, by schema type name (e.g. `['sections']`). A field whose type
   * is, or extends, one of these uses it.
   */
  types: string[]
  /**
   * The site page that renders a sample of each section (see `connectSectionPreview` in
   * `sanity-plugin-section-picker/preview`). A relative URL resolves against the Studio's origin.
   */
  previewUrl: string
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
  viewport: {width: number; height: number}
}
