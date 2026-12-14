import { describe, expect, it } from 'vitest';
import {
  metaDescription,
  isTabShown,
  parseLegacyTab,
  postPath,
  profileTitle,
  tabPath,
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

  it('cuts at the last full sentence when one fits', () => {
    const first = `${'a'.repeat(100)}.`;
    const text = `${first} ${'b'.repeat(100)}.`;
    expect(metaDescription(text)).toBe(first);
  });

  it('keeps paragraphs apart', () => {
    expect(metaDescription('<p>One.</p><p>Two.</p>')).toBe('One. Two.');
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

describe('isTabShown', () => {
  const withPosts = {
    pages: [{ id: 'p', type: 'page', hidden: false, isBlurred: false }],
  } as any;

  it('has a Writing page when the profile has posts', () => {
    expect(isTabShown('writing', withPosts)).toBe(true);
  });

  it('has no page for a tab that is off or empty', () => {
    expect(
      isTabShown('writing', {
        ...withPosts,
        preferences: { writingEnabled: false },
      }),
    ).toBe(false);
    expect(isTabShown('writing', { pages: [] } as any)).toBe(false);
    expect(isTabShown('gallery', withPosts)).toBe(false);
    expect(isTabShown('about', withPosts)).toBe(true);
  });
});

describe('profile tab addresses', () => {
  it('gives each tab and post a path under the profile', () => {
    expect(tabPath('about')).toBe('');
    expect(tabPath('writing')).toBe('/writing');
    expect(tabPath('gallery')).toBe('/gallery');
    expect(postPath('hello-world')).toBe('/writing/hello-world');
  });

  it('reads only the retired ?tab= values, so they can be redirected', () => {
    expect(parseLegacyTab('gallery')).toBe('gallery');
    expect(parseLegacyTab('writing')).toBe('writing');
    expect(parseLegacyTab('admin')).toBeUndefined();
    expect(parseLegacyTab(undefined)).toBeUndefined();
  });
});

describe('profile tabs', () => {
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
