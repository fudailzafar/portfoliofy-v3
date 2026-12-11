import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import sql from '@/lib/server/db';
import { getAllPageAttachments } from '@/lib/resume';
import type { ResumeDataSchemaType } from '@/lib/resume';
import { getUserData } from './[username]/utils';
import { SITE_URL, classifyHost } from '@/lib/site';
import { postPath, tabPath, visibleTabs } from '@/lib/seo';

// A real date or none: a lastmod that always says "now" teaches crawlers to
// ignore it, and Google recrawls edited profiles from this date.
const toDate = (value?: string | Date | null) => {
  const date = value ? new Date(value) : null;
  return date && !isNaN(date.getTime()) ? date : undefined;
};

// The profile, its Writing and Gallery tabs when they have something public,
// and each post. The Gallery entry lists its images for image search.
function profileEntries(
  baseUrl: string,
  resumeData: ResumeDataSchemaType,
  updatedAt: string | Date | null | undefined,
  priority: number,
): MetadataRoute.Sitemap {
  const pages = getAllPageAttachments(resumeData);
  const lastModified = toDate(updatedAt);
  const galleryImages = (resumeData.gallery || [])
    .filter((p) => !p.hidden && p.type === 'image' && p.url)
    .map((p) => p.url as string);
  const tabs = visibleTabs(resumeData).filter(
    (tab) => tab !== 'about' && (tab !== 'writing' || pages.length > 0),
  );

  return [
    { url: baseUrl, lastModified, changeFrequency: 'weekly', priority },
    ...tabs.map((tab) => ({
      url: `${baseUrl}${tabPath(tab)}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: priority - 0.1,
      ...(tab === 'gallery' &&
        galleryImages.length > 0 && { images: galleryImages }),
    })),
    ...pages.map((page) => ({
      url: `${baseUrl}${postPath(page.slug as string)}`,
      lastModified: toDate(page.updatedAt || page.createdAt),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];
}

// portfoliofy.site itself: marketing pages, every live user's profile at
// portfoliofy.site/{username}, and every one of their blog posts.
async function getMainDomainSitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${SITE_URL}/faq`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/connect`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
  ];

  try {
    const rows = await sql`
      SELECT u.username, r.resume_data as "resumeData",
        r.updated_at as "updatedAt"
      FROM users u
      JOIN resumes r ON u.id = r.user_id
      WHERE r.status = 'live'
    `;

    const entries: MetadataRoute.Sitemap = [];
    for (const row of rows ?? []) {
      const resumeData =
        typeof row.resumeData === 'string'
          ? JSON.parse(row.resumeData)
          : row.resumeData;
      entries.push(
        ...profileEntries(
          `${SITE_URL}/${row.username}`,
          resumeData,
          row.updatedAt,
          0.8,
        ),
      );
    }

    return [...staticEntries, ...entries];
  } catch (error) {
    console.error('Failed to generate dynamic sitemap entries:', error);
    return staticEntries;
  }
}

// On a user's subdomain or custom domain, list just that user's pages.
async function getSingleUserSitemap(
  identifier: string,
  baseUrl: string,
): Promise<MetadataRoute.Sitemap> {
  try {
    const { resume } = await getUserData(identifier);
    if (!resume?.resumeData) return [];

    return profileEntries(baseUrl, resume.resumeData, resume.updatedAt, 1);
  } catch (error) {
    console.error('Failed to generate single-user sitemap entries:', error);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const host = classifyHost((await headers()).get('host'));

  if (host.kind === 'main') {
    return getMainDomainSitemap();
  }

  const identifier = host.kind === 'subdomain' ? host.username : host.hostname;
  return getSingleUserSitemap(identifier, `https://${host.hostname}`);
}
