import { describe, expect, it } from 'vitest';
import { stampPageUpdates } from './pageDates';
import type { ResumeDataSchemaType } from '@/lib/resume';

const data = (pages: Record<string, unknown>[]) =>
  ({ pages }) as unknown as ResumeDataSchemaType;

const NOW = new Date('2026-12-10T10:00:00Z');
const STAMP = '2026-12-10T10:00:00.000Z';

describe('stampPageUpdates', () => {
  const stored = data([
    {
      id: 'a',
      title: 'A',
      content: '<p>one</p>',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    { id: 'b', title: 'B', content: '<p>two</p>' },
  ]);

  it('stamps a page whose content changed', () => {
    const out = stampPageUpdates(
      data([{ id: 'a', title: 'A', content: '<p>edited</p>' }]),
      stored,
      NOW,
    );
    expect(out.pages[0].updatedAt).toBe(STAMP);
  });

  it('stamps a page whose title changed', () => {
    const out = stampPageUpdates(
      data([{ id: 'b', title: 'B2', content: '<p>two</p>' }]),
      stored,
      NOW,
    );
    expect(out.pages[0].updatedAt).toBe(STAMP);
  });

  it('keeps the stored date on an unchanged page', () => {
    const out = stampPageUpdates(
      data([{ id: 'a', title: 'A', content: '<p>one</p>' }]),
      stored,
      NOW,
    );
    expect(out.pages[0].updatedAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('leaves an unchanged page without a date if it never had one', () => {
    const out = stampPageUpdates(
      data([{ id: 'b', title: 'B', content: '<p>two</p>' }]),
      stored,
      NOW,
    );
    expect(out.pages[0]).not.toHaveProperty('updatedAt');
  });

  it('ignores a date the client sends', () => {
    const out = stampPageUpdates(
      data([
        {
          id: 'a',
          title: 'A',
          content: '<p>one</p>',
          updatedAt: '2030-01-01T00:00:00.000Z',
        },
      ]),
      stored,
      NOW,
    );
    expect(out.pages[0].updatedAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('stamps a new page', () => {
    const out = stampPageUpdates(
      data([{ id: 'c', title: 'C', content: '' }]),
      stored,
      NOW,
    );
    expect(out.pages[0].updatedAt).toBe(STAMP);
  });

  it('passes through a profile with no pages or no stored profile', () => {
    expect(stampPageUpdates(data([]), stored, NOW).pages).toEqual([]);
    expect(stampPageUpdates(null, stored, NOW)).toBeNull();
    const first = stampPageUpdates(
      data([{ id: 'a', title: 'A', content: 'x' }]),
      undefined,
      NOW,
    );
    expect(first.pages[0].updatedAt).toBe(STAMP);
  });
});
