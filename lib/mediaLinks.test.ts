import { describe, expect, it } from 'vitest';
import { mediaIdFromPath, mediaLinkIndex, slugSegment } from './mediaLinks';

const img = (id: string, extra = {}) => ({
  id,
  type: 'image' as const,
  url: `https://portfoliofy.s3.amazonaws.com/${id}.jpg`,
  hidden: false,
  isBlurred: false,
  ...extra,
});

const data: any = {
  preferences: { writingEnabled: true, galleryEnabled: true },
  gallery: [
    { ...img('g1'), caption: 'Sunrise' },
    { ...img('g2'), hidden: true },
    { id: 'p1', type: 'page', hidden: false },
  ],
  workExperience: [
    { company: 'Acme Co.', hidden: false, attachments: [img('w1')] },
    { company: 'Secret', hidden: true, attachments: [img('w2')] },
  ],
  education: [{ school: 'BSA Crescent', attachments: [img('e1')] }],
  projects: [
    {
      title: 'Peppercorn',
      attachments: [
        { ...img('v1'), type: 'video', poster: 'https://x/poster.jpg' },
      ],
    },
  ],
  showcase: [{ attachments: [img('s1')] }],
  writing: [{ title: 'A piece', attachments: [img('a1')] }],
  sideProjects: [],
  speaking: [],
  exhibitions: [],
  features: [],
  volunteering: [],
  awards: [],
  certifications: [],
};

describe('slugSegment', () => {
  it('lowercases and joins words', () => {
    expect(slugSegment('Acme Co.')).toBe('acme-co');
  });
  it('drops accents and symbols', () => {
    expect(slugSegment('Café — São Paulo!')).toBe('cafe-sao-paulo');
  });
  it('never comes back empty', () => {
    expect(slugSegment('')).toBe('item');
    expect(slugSegment('தமிழ்')).toBe('item');
  });
  it('is capped at 60 characters, without a trailing dash', () => {
    const slug = slugSegment('word '.repeat(30));
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.endsWith('-')).toBe(false);
  });
});

describe('mediaLinkIndex', () => {
  const index = mediaLinkIndex(data);

  it('gives Gallery photos /gallery/<id> on the Gallery tab', () => {
    expect(index.get('g1')).toMatchObject({
      tab: 'gallery',
      path: '/gallery/g1',
      description: 'Sunrise',
    });
  });

  it('gives section media /<section>/<title>/<id> on About', () => {
    expect(index.get('w1')).toMatchObject({
      tab: 'about',
      path: '/work/acme-co/w1',
    });
    expect(index.get('e1')?.path).toBe('/education/bsa-crescent/e1');
    expect(index.get('v1')).toMatchObject({
      type: 'video',
      poster: 'https://x/poster.jpg',
      path: '/projects/peppercorn/v1',
    });
  });

  it('names the writing section articles, and untitled strips item', () => {
    expect(index.get('a1')?.path).toBe('/articles/a-piece/a1');
    expect(index.get('s1')?.path).toBe('/showcase/item/s1');
  });

  it('leaves out hidden items and page stubs', () => {
    expect(index.has('g2')).toBe(false);
    expect(index.has('w2')).toBe(false);
    expect(index.has('p1')).toBe(false);
  });

  it('leaves out the Gallery when it is switched off', () => {
    const off = mediaLinkIndex({
      ...data,
      preferences: { writingEnabled: true, galleryEnabled: false },
    });
    expect(off.has('g1')).toBe(false);
    expect(off.has('w1')).toBe(true);
  });
});

describe('mediaIdFromPath', () => {
  it('reads the id on the main site, under /<username>', () => {
    expect(mediaIdFromPath('/ada/gallery/g1')).toBe('g1');
    expect(mediaIdFromPath('/ada/work/acme-co/w1')).toBe('w1');
  });
  it('reads it on a subdomain or custom domain, where the profile is the root', () => {
    expect(mediaIdFromPath('/gallery/g1')).toBe('g1');
    expect(mediaIdFromPath('/work/acme-co/w1')).toBe('w1');
  });
  it('is null for tabs, posts and the profile', () => {
    expect(mediaIdFromPath('/ada')).toBeNull();
    expect(mediaIdFromPath('/ada/gallery')).toBeNull();
    expect(mediaIdFromPath('/ada/writing/notes')).toBeNull();
    expect(mediaIdFromPath('/writing/notes')).toBeNull();
    expect(mediaIdFromPath('/')).toBeNull();
  });
});
