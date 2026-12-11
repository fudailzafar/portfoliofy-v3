import { NextResponse } from 'next/server';
import { postPath } from '@/lib/seo';
import { auth } from '@/auth';
import {
  getPageViewSeries,
  getPageViewsBySlug,
  getCustomDomainByUserId,
  getResume,
  getUsernameById,
  type PageViewRange,
} from '@/lib/server/dbActions';
import { getAllPageAttachments } from '@/lib/resume';
import { SITE_HOST } from '@/lib/site';
import { buildTopPages } from '@/lib/topPages';

const VALID_RANGES: PageViewRange[] = ['week', 'month', 'year', 'all'];

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const rangeParam = searchParams.get('range');
    const range: PageViewRange = VALID_RANGES.includes(
      rangeParam as PageViewRange,
    )
      ? (rangeParam as PageViewRange)
      : 'week';
    const viaCustomDomain = searchParams.get('domain') === 'custom';

    const userId = session.user.id;
    const customDomain = await getCustomDomainByUserId(userId);
    const useCustomDomain = viaCustomDomain && !!customDomain;
    const [series, viewsBySlug, resume, username] = await Promise.all([
      getPageViewSeries(userId, range, useCustomDomain),
      getPageViewsBySlug(userId, range, useCustomDomain),
      getResume(userId),
      getUsernameById(userId),
    ]);
    const total = series.reduce((sum, day) => sum + day.views, 0);

    // The address a visitor sees: the custom domain, or the Portfoliofy one.
    const base = useCustomDomain ? customDomain : `${SITE_HOST}/${username}`;
    const topPages = buildTopPages(
      [
        { slug: null, label: base },
        ...getAllPageAttachments(resume?.resumeData).map((page) => ({
          slug: page.slug as string,
          label: `${base}${postPath(page.slug as string)}`,
        })),
      ],
      viewsBySlug,
      total,
    );

    return NextResponse.json({
      total,
      series,
      topPages,
      hasCustomDomain: !!customDomain,
      customDomain,
    });
  } catch (error) {
    console.error('Failed to get insights:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    );
  }
}
