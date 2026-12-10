import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import sql from '@/lib/server/db';
import { getAllPageAttachments } from '@/lib/resume';
import type { ResumeDataSchemaType } from '@/lib/resume';
import { getUserData } from './[username]/utils';
import { SITE_URL, classifyHost } from '@/lib/site';

function pageEntries(
  baseUrl: string,
  resumeData: ResumeDataSchemaType,
): MetadataRoute.Sitemap {
  return getAllPageAttachments(resumeData).map((page) => ({
    url: `${baseUrl}/${page.slug}`,
    lastModified:
      page.updatedAt || page.createdAt
        ? new Date((page.updatedAt || page.createdAt) as string)
        : new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));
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
      SELECT u.username, r.resume_data as "resumeData"
      FROM users u
      JOIN resumes r ON u.id = r.user_id
      WHERE r.status = 'live'
    `;

    const profileEntries: MetadataRoute.Sitemap = [];
    for (const row of rows ?? []) {
      const baseUrl = `${SITE_URL}/${row.username}`;
      profileEntries.push({
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
      });

      const resumeData =
        typeof row.resumeData === 'string'
          ? JSON.parse(row.resumeData)
          : row.resumeData;
      profileEntries.push(...pageEntries(baseUrl, resumeData));
    }

    return [...staticEntries, ...profileEntries];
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

    return [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 1,
      },
      ...pageEntries(baseUrl, resume.resumeData),
    ];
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
