# sanity-plugin-section-picker

A page-builder "Add item" picker for Sanity Studio arrays: a two-column popover with the array's types on the left and a live preview of the hovered section on the right, rendered by your own site.

- **Studio plugin** (`sanity-plugin-section-picker`): replaces only the array's "Add item" button. The list, sorting, item menus and insertion stay native. The left column mirrors Sanity's insert menu: its search, `insertMenu` groups as tabs, and each type's schema title and icon.
- **Preview runtime** (`sanity-plugin-section-picker/preview`): a framework-agnostic function for the site page the picker frames. It shows the sample the Studio asks for and reports its height.

The site renders the samples, so previews always match production: same components, same CSS, same data. No screenshots, API route or headless browser.

## Install

```bash
npm install sanity-plugin-section-picker
```

## Studio

```ts
import {sectionPicker} from 'sanity-plugin-section-picker'

export default defineConfig({
  plugins: [sectionPicker({types: ['sections'], previewUrl: '/section-preview'})],
})
```

| Option       | Default                      |                                                                                                 |
| ------------ | ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `types`      | required                     | Array schema types that get the picker, by name. A field whose type is, or extends, one uses it |
| `previewUrl` | required                     | The site page that renders the samples. A relative URL resolves against the Studio's origin     |
| `viewport`   | `{width: 1280, height: 800}` | The size samples render at before they're scaled into the picker                                |

Arrays with `disableActions: ['add']` or `readOnly` behave as they do natively.

## Preview page

Render one sample of each section type, each wrapped in an element with `data-section-preview="<type name>"` and the `hidden` attribute, then connect once they're in the DOM:

```html
<main data-section-preview="hero" hidden><!-- your Hero component --></main>
<main data-section-preview="faq" hidden><!-- your FAQ component --></main>
```

```ts
import {connectSectionPreview} from 'sanity-plugin-section-picker/preview'

const disconnect = connectSectionPreview()
```

| Option    | Default           |                                                                                      |
| --------- | ----------------- | ------------------------------------------------------------------------------------ |
| `origins` | the page's origin | Origins of the Studios allowed to drive the page. Add yours if it's served elsewhere |

Where the sample content comes from is up to you. A singleton document with one section array (a "section library") works well: editors curate the samples, and the page renders them through the same code as any other page. Types without a sample, and samples that render nothing, show "No preview available".

Keep the page out of search engines (`<meta name="robots" content="noindex">`). It is framed with `sandbox="allow-scripts allow-same-origin"` and is inert: it can't be focused or clicked.

### How it works

The picker loads `previewUrl` once in a hidden iframe at the viewport size and keeps it loaded while the popover is open. Hovering or focusing a type posts `show` to the page, which un-hides that sample and reports its height. The Studio scales the frame to fit the preview column. Messages are checked against the Studio's and the page's origins.

## License

MIT
