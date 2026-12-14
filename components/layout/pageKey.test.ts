import { describe, expect, it } from 'vitest';
import { pageKey } from './ClientLayoutWrapper';

describe('pageKey', () => {
  it('keeps a profile and its tabs on one key, so a tab switch does not remount', () => {
    expect(pageKey('/ada')).toBe('/ada');
    expect(pageKey('/ada/writing')).toBe('/ada');
    expect(pageKey('/ada/gallery')).toBe('/ada');
    expect(pageKey('/ada/writing/')).toBe('/ada');
  });

  it('does the same on a subdomain or custom domain, where the profile is the root', () => {
    expect(pageKey('/')).toBe('/');
    expect(pageKey('/writing')).toBe('/');
    expect(pageKey('/gallery')).toBe('/');
  });

  it('gives a post, and other pages, their own key', () => {
    expect(pageKey('/ada/writing/notes')).toBe('/ada/writing/notes');
    expect(pageKey('/writing/notes')).toBe('/writing/notes');
    expect(pageKey('/faq')).toBe('/faq');
  });

  it('keeps a profile on one key while one of its photos or videos is open', () => {
    expect(pageKey('/ada/gallery/g1')).toBe('/ada');
    expect(pageKey('/ada/work/acme-co/w1')).toBe('/ada');
    expect(pageKey('/gallery/g1')).toBe('/');
    expect(pageKey('/work/acme-co/w1')).toBe('/');
  });
});
