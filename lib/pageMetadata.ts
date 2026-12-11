import type { Metadata } from 'next';

export const SITE_TITLE = 'Portfoliofy - Customizable professional profiles';
export const SITE_DESCRIPTION =
  'Portfoliofy is a drag-and-drop portfolio builder that helps professionals put together a polished, customizable profile in minutes.';

/**
 * Metadata for a Portfoliofy page that is its own address. The root layout
 * sets no canonical or og:url, so a page that skips this would inherit the
 * home page's. Next replaces `openGraph` as a whole when a page sets it, so
 * the shared fields are repeated here.
 */
export function pageMetadata({
  path,
  title,
  description,
}: {
  path: string;
  title: string;
  description?: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description: description ?? SITE_DESCRIPTION,
      url: path,
      siteName: 'Portfoliofy',
      images: [{ url: '/opengraph-image.png', width: 1200, height: 630 }],
      type: 'website',
    },
  };
}
