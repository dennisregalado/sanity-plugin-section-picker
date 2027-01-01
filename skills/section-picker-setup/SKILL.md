---
name: section-picker-setup
description: >
  Set up sanity-plugin-section-picker: the page-builder "Add item" picker with a live preview of
  each section rendered by the site, a Section Library of sample sections that become insertable
  variants, families that group several section types under one row, and the framework-agnostic
  preview page (`connectSectionPreview`). Use when adding the picker to a Studio, building or
  changing the preview page, curating Section Library samples, grouping types into a family, or
  debugging a preview that shows "No preview available", a spinner, or a blank sample.
metadata:
  source: 'sanity-plugin-section-picker'
---

# Section picker setup

`sanity-plugin-section-picker` has two halves that meet at one URL:

| Half            | Import                                 | Runs in          | Job                                                                                |
| --------------- | -------------------------------------- | ---------------- | ---------------------------------------------------------------------------------- |
| Studio plugin   | `sanity-plugin-section-picker`         | Browser (Studio) | Replaces the array's "Add item" button with the picker; frames `previewUrl`        |
| Preview runtime | `sanity-plugin-section-picker/preview` | Browser (site)   | `connectSectionPreview()`: shows the sample the Studio asks for, reports its height |

The site renders every sample with its own section components, so previews match production. There is no screenshot service, API route or headless browser. The two halves talk over `postMessage`; the Studio sends `connect` and `show`, the page answers `ready` (the sample ids it has) and `size`.

Without a library, each type has one sample, identified by its type name. With a **Section Library** (a document whose array holds sample sections), every sample is a **variant**: the picker previews it by its `_key` and inserts a copy of it.

## 1. Inventory before writing anything

Answer these from the code and write the answers down:

- **The page-builder array type.** The named array type (e.g. `sections`, `pageBuilder`) whose fields get the picker. A field whose type is, or extends, it uses the picker; other arrays stay native.
- **How the site renders sections.** The one component or function that turns an array item into markup by `_type` (a registry, a switch, a map of components). The preview page must use it, not a copy.
- **How each section loads its data.** Sections that fetch more data (products, referenced documents, a feed) must load it themselves when rendered. If the site only prefetches that data in a route loader, the section renders empty on the preview page (step 4).
- **Draft reads.** How the site reads drafts for Visual Editing or Presentation (a preview cookie, `draftMode()`, a perspective). Library samples are curated as drafts, so the preview page must read drafts when the Studio frames it.
- **Where the Studio is hosted.** Embedded in the site (e.g. `/studio`): a relative `previewUrl` works and no `origins` are needed. Hosted elsewhere (`*.sanity.studio`): `previewUrl` is absolute and the page passes the Studio's origin in `origins`.
- **Site chrome.** Which layout wraps pages (header, footer, banners, analytics, consent). The preview page shows sections only, so it sits outside that layout.
- **Look-alike types.** Groups of types editors confuse (several heroes, several media layouts). Each group can become a family (step 3).
- **Existing `insertMenu`.** Its groups become the picker's tabs; its views are replaced.

## 2. Studio plugin

```bash
npm install sanity-plugin-section-picker
```

Peers: `sanity` 7, `react` 19.

```ts
import { defineConfig } from 'sanity';
import { sectionPicker } from 'sanity-plugin-section-picker';

export default defineConfig({
	// ...
	plugins: [
		sectionPicker({
			types: ['sections'], // the page-builder array type(s), by name
			previewUrl: '/section-preview', // relative to the Studio's origin, or absolute
			library: { type: 'sectionLibrary', field: 'sections' }, // optional
			families: [
				// optional: one row, opening a nested list, in the order of `of`
				{ name: 'hero', title: 'Hero', of: ['heroEditorial', 'heroImage', 'heroSplit'] }
			]
			// viewport: { width: 1280, height: 800 }, // the size samples render at before scaling
		})
	]
});
```

"Add item" and each item's "Add item before" / "Add item after" open the picker, which inserts at that place. Sorting, the rest of the item menus, `disableActions` and `readOnly` stay native. Rows use each type's schema `title` and `icon`; nested rows use the item's own Studio preview. A section type with a boolean `hidden` field gets an eye button on its array rows (shown on hover, always shown when hidden) that sets `hidden: true` on the item and unsets it again; the site should filter `hidden != true`.

## 3. Section Library and families

The library is one document (the first of its type, draft first) whose array field is the page-builder array type:

```ts
import { defineField, defineType } from 'sanity';

export default defineType({
	name: 'sectionLibrary',
	title: 'Section Library',
	type: 'document',
	fields: [defineField({ name: 'sections', type: 'sections' })],
	preview: { prepare: () => ({ title: 'Section Library' }) }
});
```

- **Make it a singleton** in the Structure tool and leave it out of routing, sitemaps and search. It is never a page.
- **Fill it from real pages.** Copy sections that already render well on the site, one per layout an editor should be able to start from: every value of a layout option (text position, compact or tall, image left or right) and every optional part that changes the look (a second image, a scroll effect). Different copy alone is not a variant. A script can group published sections by type, option values and which fields are filled, and add one sample per group that the library lacks.
- **Copies.** Picking a variant inserts a deep copy with a new top-level `_key`. Nested keys stay, as with Sanity's own Duplicate (Portable Text mark definitions point at them). References stay references.
- **Types without a sample** insert an empty item and show "No preview available".
- **Order.** The picker lists types in schema order; a family sits where its first member would and lists its members in the order of `of`; a type's samples follow their order in the library. Order `of` the way the design does (e.g. a designer's layout sheet).

### Studio previews that tell variants apart

Nested rows render each sample's own Studio preview, so two samples of the same type with the same title look identical. Put the layout first in the subtitle, before the content: "Centre · Meet our makers", "Split, photo · Introducing Bosque", "Tall · …". The picker cuts long subtitles short, so the variant leads. A small helper keeps it consistent:

```ts
export function variant(parts: Array<string | false | null | undefined>, subtitle?: string) {
	const label = parts.filter(Boolean).join(', ');
	return [label, subtitle].filter(Boolean).join(' · ') || undefined;
}

preview: {
	select: { title: 'title', textPosition: 'textPosition' },
	prepare: ({ title, textPosition }) => ({
		title: 'Image Hero',
		subtitle: variant([textPositions.find((o) => o.value === (textPosition ?? 'bottom-left'))?.title], title)
	})
}
```

Read labels from the field's own `options.list` so the preview and the input never disagree.

## 4. Preview page

One route on the site (e.g. `/section-preview`), outside the site's chrome:

1. **Read the samples.** With a library, query the library document (drafts when the Studio frames the page in preview mode) and its array with the same projection pages use. Without a library, render one sample per type from fixtures.
2. **Render each sample with the site's own section renderer**, wrapped in its own element with `hidden` and `data-section-preview="<_key>"` (the type name without a library). A `<main>` per sample keeps rules such as "the first section slides under the header" working.
3. **Call `connectSectionPreview()` once the samples are in the DOM**, and call the returned function on unmount. Pass `origins: ['https://my-project.sanity.studio']` when the Studio is on another origin.
4. **Keep it private**: `<meta name="robots" content="noindex,nofollow">`, no analytics, consent banners or popups.

Read the reference file for the site's framework before writing the route:

- SvelteKit: [`references/sveltekit.md`](references/sveltekit.md)
- Next.js App Router, React Router, anything else: [`references/other.md`](references/other.md)

### Sections that load their own data

A sample must render from the page alone. A section whose data (Shopify products, a referenced feed) is only fetched by a route loader, or that renders its data inside a client-only await, shows nothing here even though it works on real pages. Load the data in the section itself, awaited during server rendering (a top-level `await` in Svelte, an async server component in React), like the site's other data-loading sections. That also puts the content in the first HTML on real pages.

## 5. Fit it to the site, not the other way round

The package is site-agnostic. Section names, families, the library type, the preview URL and wording belong in the site's `sectionPicker({...})` call and its own schema. If the site needs something the options can't express, add an option to the package with a generic default and document it here and in the README. Do not fork the picker into the site.

Fixed on purpose, not options: the two-column layout and Sanity UI styling, one framed page kept loaded while the popover is open, samples scaled from `viewport` to the preview column, keyboard behaviour (↓ into the list, Enter picks the first match, → opens a nested list, ← or Escape goes back) and copy semantics.

## 6. Verify

1. Open the preview page directly in preview mode. Every sample is in the DOM, hidden. In the console, un-hide one: `document.querySelector('[data-section-preview]').hidden = false`. It renders as it does on a page.
2. Check each sample has a height: un-hide them one by one and read `getBoundingClientRect().height`. A 0 height is "No preview available" in the picker (step 4 for sections that load data).
3. In the Studio, open "Add item" on a page. Hovering or focusing a row previews it; a family row has a chevron and opens its variants; search lists matching variants directly.
4. Pick a variant on a scratch document and compare it with the library sample: same content, new `_key`.

## Pitfalls

- **"No preview available" for a sample that exists.** The page did not render that id: it read the published library while the sample is only in a draft, filtered the section out (`hidden` sections, unknown types), or the section rendered nothing.
- **Endless spinner.** The page never answered `ready`: `connectSectionPreview` was not called, ran before the samples were in the DOM, or the Studio's origin is not in `origins`.
- **Preview at phone width.** Something capped the frame's width. The Studio's global `iframe { max-width: 100% }` is overridden inline by the plugin (`max-width: none`), but an `!important` rule from a Studio theme or another plugin wins; remove it.
- **Duplicate `_key`s in the library.** Each sample needs a unique `_key`; copying a section from several pages can repeat one (e.g. every page's `hero`). Give copies new keys when seeding.
- **Stale Studio bundle after upgrading.** Vite caches optimized dependencies: clear `node_modules/.vite` and restart the dev server.
