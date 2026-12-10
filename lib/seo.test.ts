import { describe, expect, it } from 'vitest';
import {
  metaDescription,
  parseProfileTab,
  profileTitle,
  shownTab,
  visibleTabs,
} from './seo';

describe('metaDescription', () => {
  it('strips tags and collapses whitespace', () => {
    expect(metaDescription('<p>Hello</p>\n<p>world</p>')).toBe('Hello world');
  });

  it('keeps text that already fits', () => {
    const text = 'a'.repeat(155);
    expect(metaDescription(text)).toBe(text);
  });

  it('cuts long text at a word boundary and adds an ellipsis', () => {
    const text = 'word '.repeat(60);
    const out = metaDescription(text);
    expect(out.length).toBeLessThanOrEqual(155);
    expect(out.endsWith('word…')).toBe(true);
  });

  it('decodes entities so snippets read "R&D", not "R&amp;D"', () => {
    expect(metaDescription('<p>R&amp;D &lt;3 &quot;labs&quot;</p>')).toBe(
      'R&D <3 "labs"',
    );
  });

  it('falls back when the HTML has no text', () => {
    expect(metaDescription('<p></p>', 'Designer')).toBe('Designer');
    expect(metaDescription(undefined)).toBe('');
  });
});

describe('profileTitle', () => {
  const header = { name: 'Ada', shortAbout: '', location: '' } as any;

  it('is the name alone without a role or place', () => {
    expect(profileTitle(header)).toBe('Ada');
  });

  it('reads like the line under the name on the profile', () => {
    expect(
      profileTitle({ ...header, shortAbout: 'Engineer', location: 'London' }),
    ).toBe('Ada · Engineer in London');
    expect(profileTitle({ ...header, location: 'London' })).toBe(
      'Ada · London',
    );
  });
});

describe('shownTab', () => {
  const withPosts = {
    pages: [{ id: 'p', type: 'page', hidden: false, isBlurred: false }],
  } as any;

  it('opens Writing from the address when the profile has posts', () => {
    expect(shownTab('writing', withPosts)).toBe('writing');
  });

  it('falls back to About for a tab that is off or unknown', () => {
    expect(
      shownTab('writing', {
        ...withPosts,
        preferences: { writingEnabled: false },
      }),
    ).toBe('about');
    expect(shownTab('writing', { pages: [] } as any)).toBe('about');
    expect(shownTab('admin', withPosts)).toBe('about');
  });
});

describe('profile tabs', () => {
  it('reads only known tabs from the address', () => {
    expect(parseProfileTab('gallery')).toBe('gallery');
    expect(parseProfileTab('writing')).toBe('writing');
    expect(parseProfileTab('admin')).toBe('about');
    expect(parseProfileTab(undefined)).toBe('about');
  });

  it('shows Writing and Gallery only when they have something to show', () => {
    const page = { id: 'p', type: 'page', hidden: false, isBlurred: false };
    const photo = { id: 'g', type: 'image', hidden: false };
    expect(visibleTabs({ pages: [], gallery: [] } as any)).toEqual(['about']);
    expect(
      visibleTabs({
        pages: [page],
        gallery: [photo],
        preferences: { writingEnabled: true, galleryEnabled: true },
      } as any),
    ).toEqual(['about', 'writing', 'gallery']);
    // Gallery is off until the owner turns it on.
    expect(visibleTabs({ pages: [], gallery: [photo] } as any)).toEqual([
      'about',
    ]);
    expect(
      visibleTabs({
        pages: [{ ...page, hidden: true }],
        gallery: [{ ...photo, hidden: true }],
        preferences: { writingEnabled: true, galleryEnabled: true },
      } as any),
    ).toEqual(['about']);
  });
});

describe('shownTab with the gallery', () => {
  it('never opens a gallery the owner has turned off', () => {
    const photo = { id: 'g', type: 'image', hidden: false };
    expect(shownTab('gallery', { pages: [], gallery: [photo] } as any)).toBe(
      'about',
    );
    expect(
      shownTab('gallery', {
        pages: [],
        gallery: [photo],
        preferences: { writingEnabled: true, galleryEnabled: true },
      } as any),
    ).toBe('gallery');
  });
});
