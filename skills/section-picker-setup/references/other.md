# Preview page in other frameworks

The runtime is plain DOM: render the samples, then call `connectSectionPreview()` in the browser once they are in the document. Keep the route outside the site's layout (no header, footer, analytics or consent banner) and add `<meta name="robots" content="noindex,nofollow">`.

## Next.js App Router

```tsx
// app/(preview)/section-preview/page.tsx — outside the (site) layout group
import { draftMode } from 'next/headers';
import { Section } from '@/components/section'; // the site's renderer, by _type
import { client } from '@/sanity/client';
import { SectionPreviewConnect } from './connect';

export const metadata = { robots: { index: false, follow: false } };

export default async function SectionPreviewPage() {
	const { isEnabled } = await draftMode();
	const library = await client.fetch(
		`*[_type == "sectionLibrary"][0]{ sections[] ${sectionProjection} }`,
		{},
		isEnabled ? { perspective: 'drafts', useCdn: false, token: process.env.SANITY_API_READ_TOKEN } : {}
	);
	return (
		<>
			{library?.sections?.map((section) => (
				<main key={section._key} data-section-preview={section._key} hidden>
					<Section section={section} />
				</main>
			))}
			<SectionPreviewConnect />
		</>
	);
}
```

```tsx
// app/(preview)/section-preview/connect.tsx
'use client';
import { useEffect } from 'react';
import { connectSectionPreview } from 'sanity-plugin-section-picker/preview';

export function SectionPreviewConnect() {
	useEffect(() => connectSectionPreview(), []);
	return null;
}
```

Sections that fetch their own data should be async server components (or read data passed down from the page), so they render on this page without a route-specific prefetch.

## React Router / Remix

Load the library in the route's `loader` (drafts in preview mode), render the samples as above, and connect in a `useEffect` in the route component.

## Static or other sites

Any page works: emit one `hidden` wrapper per sample with `data-section-preview`, load the runtime as a module, and call it after the DOM is ready:

```html
<script type="module">
	import { connectSectionPreview } from '/assets/section-picker-preview.js';
	connectSectionPreview({ origins: ['https://my-project.sanity.studio'] });
</script>
```

Pass `origins` whenever the Studio is not served from the same origin as the page.
