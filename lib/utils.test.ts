import { describe, expect, it } from 'vitest';
import { getCanonicalUrl } from './utils';
import { SITE_URL } from './site';

describe('getCanonicalUrl', () => {
  it('puts a profile under its username, or at the root of its own domain', () => {
    expect(getCanonicalUrl('ada', null)).toBe(`${SITE_URL}/ada`);
    expect(getCanonicalUrl('ada', 'ada.dev')).toBe('https://ada.dev');
  });

  it('puts a post under /writing', () => {
    expect(getCanonicalUrl('ada', null, 'notes')).toBe(
      `${SITE_URL}/ada/writing/notes`,
    );
    expect(getCanonicalUrl('ada', 'ada.dev', 'notes')).toBe(
      'https://ada.dev/writing/notes',
    );
  });
});
