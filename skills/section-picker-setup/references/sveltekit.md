# SvelteKit preview page

Put the route outside the layout group that adds the site's chrome, e.g. `src/routes/section-preview/+page.svelte` next to a `(site)` group, so no header, footer or analytics load.

## Data

Read the library with the same Sanity client and projection pages use, with drafts when the request is in preview mode (however the site already decides that for Visual Editing):

```ts
// src/lib/server/section-library.ts (or a remote function)
export const SECTION_LIBRARY_QUERY = `*[_type == "sectionLibrary"][0]{ _id, sections[] ${sectionProjection} }`;
```

Use the site's own section projection (`sectionProjection` above), so samples get the same fields, resolved references and image data as on a page.

## Page

```svelte
<script lang="ts">
	import { connectSectionPreview } from 'sanity-plugin-section-picker/preview';
	import Section from '$lib/components/Section.svelte'; // the site's renderer, by _type

	let { data } = $props(); // { sections } from +page.server.ts, drafts in preview mode

	// Runs after the samples are in the DOM; the returned function disconnects on unmount.
	$effect(() => connectSectionPreview());
</script>

<svelte:head>
	<meta name="robots" content="noindex,nofollow" />
</svelte:head>

{#each data.sections as section (section._key)}
	<main data-section-preview={section._key} hidden>
		<Section {section} />
	</main>
{/each}
```

With remote functions and `await` in components, the same works without `+page.server.ts`: `const library = $derived(await getSectionLibrary(...))`. Skip samples whose `_type` has no component, so a missing component does not render an error block.

## Sections that load their own data

A section component that fetches more data (for example products from Shopify) should await it at the top level of its script:

```svelte
<script lang="ts">
	let { section } = $props();
	const products = $derived(await loadProducts(section.productIds));
</script>
```

Server rendering then waits for it, so the sample has its content in the preview page's first HTML. An `{#await promise then items}` block renders nothing on the server and relies on the route having prefetched the data; on the preview page it stays empty.

## Checks

- `svelte-check` / the project's typecheck.
- The page renders with no console errors, in preview mode and out of it (out of it, unpublished samples are simply absent).
