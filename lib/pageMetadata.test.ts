import { describe, expect, it } from 'vitest';
import { SITE_DESCRIPTION, pageMetadata } from './pageMetadata';

describe('pageMetadata', () => {
  it('gives a page its own canonical and og:url', () => {
    const meta = pageMetadata({ path: '/faq', title: 'FAQs' });
    expect(meta.alternates?.canonical).toBe('/faq');
    expect(meta.openGraph).toMatchObject({ url: '/faq', title: 'FAQs' });
  });

  it('keeps the page description, or falls back to the site one for sharing', () => {
    expect(
      pageMetadata({ path: '/connect', title: 'Connect', description: 'Hi' })
        .openGraph,
    ).toMatchObject({ description: 'Hi' });
    expect(
      pageMetadata({ path: '/terms', title: 'Terms' }).openGraph,
    ).toMatchObject({ description: SITE_DESCRIPTION });
  });
});
