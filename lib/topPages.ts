export interface TopPageRow {
  /** null is the profile itself. */
  slug: string | null;
  label: string;
  views: number;
  percent: number;
}

interface PageInput {
  slug: string | null;
  label: string;
}

// Every page the person has, ranked by views. Pages nobody opened stay in
// the list with 0 so "See all" shows everything they have written. The
// percentage is of all views in the range, the same total as the chart.
export function buildTopPages(
  pages: PageInput[],
  viewsBySlug: Map<string | null, number>,
  total: number,
): TopPageRow[] {
  return pages
    .map((page, index) => {
      const views = viewsBySlug.get(page.slug) ?? 0;
      return {
        row: {
          slug: page.slug,
          label: page.label,
          views,
          percent: total > 0 ? Math.round((views / total) * 100) : 0,
        },
        index,
      };
    })
    .sort((a, b) => b.row.views - a.row.views || a.index - b.index)
    .map(({ row }) => row);
}
