# sanity-plugin-section-picker

A page-builder "Add item" picker for Sanity Studio arrays: a two-column popover with the array's types on the left and a live preview of the hovered section on the right, rendered by your own site.

- **Studio plugin** (`sanity-plugin-section-picker`): replaces the array's "Add item" button, opens from each item's "Add item before" and "Add item after" too, and shows the items with Sanity's compact previews. The list, sorting and the rest of the item menus stay native. The left column mirrors Sanity's insert menu: its search, `insertMenu` groups as tabs, and each type's schema title and icon.
- **Preview runtime** (`sanity-plugin-section-picker/preview`): a framework-agnostic function for the site page the picker frames. It shows the sample the Studio asks for and reports its height.

The site renders the samples, so previews always match production: same components, same CSS, same data. No screenshots, API route or headless browser.

With a **section library** (a document whose array holds sample sections), every sample becomes a variant: the picker previews it and inserts a copy of its content, like a theme preset. Types with several samples, and **families** of types (every kind of hero under one "Hero" row), open a nested list of their variants, each shown as its array item would be.

## Install

```bash
npm install sanity-plugin-section-picker
```

## Studio

```ts
import {sectionPicker} from 'sanity-plugin-section-picker'

export default defineConfig({
  plugins: [
    sectionPicker({
      types: ['sections'],
      previewUrl: '/section-preview',
      library: {type: 'sectionLibrary', field: 'sections'},
      families: [{name: 'hero', title: 'Hero', of: ['hero', 'imageHero', 'splitHero']}],
    }),
  ],
})
```

| Option       | Default                      |                                                                                                 |
| ------------ | ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `types`      | required                     | Array schema types that get the picker, by name. A field whose type is, or extends, one uses it |
| `previewUrl` | required                     | The site page that renders the samples. A relative URL resolves against the Studio's origin     |
| `library`    | none                         | `{type, field}`: the document type (first document, draft first) and its array field of samples |
| `families`   | none                         | `{name, title, icon?, of}`: types listed under one row, in the order of `of`                    |
| `viewport`   | `{width: 1280, height: 800}` | The size samples render at before they're scaled into the picker                                |

The item menu's "Add item before" and "Add item after" open the picker at that item and insert the pick there, opened for editing as Sanity does. Arrays with `disableActions` (`add`, `addBefore`, `addAfter`) or `readOnly` behave as they do natively. A copied sample gets a new `_key`; its nested keys stay, as with Sanity's own Duplicate. A type without a sample inserts an empty item.

Keyboard: ↓ from the search moves into the list, Enter picks the first match, → opens a nested list, ← or Escape goes back. Searching lists matching variants directly.

### Hiding sections

Give a section type a boolean `hidden` field and its rows get an eye button, like Shopify's theme editor. It appears when the row is hovered or focused; a hidden section keeps it showing and its row is dimmed. Clicking it writes `hidden: true` on the item, and removes the field to show the section again. Keep the field out of the form with `hidden: true`, and leave such sections out on the site (`sections[hidden != true]`).

```ts
defineField({name: 'hidden', type: 'boolean', hidden: true})
```

## Preview page

Render the samples, each wrapped in an element with the `hidden` attribute and `data-section-preview` set to its id: the sample's `_key` with a library, or its type name without one. Then connect once they're in the DOM:

```html
<main data-section-preview="a1b2c3d4e5f6" hidden><!-- a Hero sample --></main>
<main data-section-preview="f6e5d4c3b2a1" hidden><!-- an FAQ sample --></main>
```

```ts
import {connectSectionPreview} from 'sanity-plugin-section-picker/preview'

const disconnect = connectSectionPreview()
```

| Option    | Default           |                                                                                      |
| --------- | ----------------- | ------------------------------------------------------------------------------------ |
| `origins` | the page's origin | Origins of the Studios allowed to drive the page. Add yours if it's served elsewhere |

With a library, the page queries the same document and renders its array through the same code as any other page, so editors curate the variants in the Studio. Types without a sample, and samples that render nothing, show "No preview available".

Keep the page out of search engines (`<meta name="robots" content="noindex">`). It is framed with `sandbox="allow-scripts allow-same-origin"` and is inert: it can't be focused or clicked.

### How it works

The picker loads `previewUrl` once in a hidden iframe at the viewport size and keeps it loaded while the popover is open. Hovering or focusing a row posts `show` to the page, which un-hides that sample and reports its height. The Studio scales the frame to fit the preview column. Messages are checked against the Studio's and the page's origins.

## Agent skill

The package ships a setup skill for coding agents (Claude Code, Codex, Cursor): the Studio options, the Section Library, families, the preview page for SvelteKit, Next.js and others, and what to check when a preview is empty.

```bash
npx sanity-plugin-section-picker skills sync    # copies skills/ into .claude/skills and .agents/skills
npx sanity-plugin-section-picker skills check   # exits 1 when the copies are out of date
```

A skill edited in the project is kept on sync unless you pass `--force`.

## License

MIT
