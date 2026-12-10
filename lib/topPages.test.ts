import { describe, expect, it } from 'vitest';
import { buildTopPages } from './topPages';

const pages = [
  { slug: null, label: 'portfoliofy.site/ada' },
  { slug: 'a', label: 'portfoliofy.site/ada/a' },
  { slug: 'b', label: 'portfoliofy.site/ada/b' },
  { slug: 'c', label: 'portfoliofy.site/ada/c' },
];

describe('buildTopPages', () => {
  it('ranks by views and gives each page its share of the total', () => {
    const rows = buildTopPages(
      pages,
      new Map<string | null, number>([
        [null, 63],
        ['a', 23],
        ['b', 7],
      ]),
      100,
    );
    expect(rows.map((r) => [r.slug, r.views, r.percent])).toEqual([
      [null, 63, 63],
      ['a', 23, 23],
      ['b', 7, 7],
      ['c', 0, 0],
    ]);
  });

  it('lists pages with no views, in their original order', () => {
    const rows = buildTopPages(pages, new Map(), 0);
    expect(rows.map((r) => r.slug)).toEqual([null, 'a', 'b', 'c']);
    expect(rows.every((r) => r.percent === 0)).toBe(true);
  });

  it('puts a busy post above the profile', () => {
    const rows = buildTopPages(
      pages,
      new Map<string | null, number>([
        [null, 2],
        ['b', 8],
      ]),
      10,
    );
    expect(rows[0]).toMatchObject({ slug: 'b', percent: 80 });
  });
});
