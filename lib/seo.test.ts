import { describe, expect, it } from 'vitest';
import { metaDescription, profileTitle, shownTab } from './seo';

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
