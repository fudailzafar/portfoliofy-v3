import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { Metadata } from 'next';
import { isOwnS3ImageUrl, getCanonicalUrl } from '@/lib/utils';
import { getCachedCustomDomainByUserId } from '@/lib/server/cachedFunctions';
import { SITE_URL } from '@/lib/site';
import { PageLockScreen } from './PageLockScreen';
import { PostBody } from './PostBody';
import {
  getPostViewProps,
  isPageLocked,
  postRootClassName,
  resolvePage,
} from './postView';
import { recordPageView } from '@/lib/server/dbActions';
import { getVisitorKey } from '@/lib/server/visitorKey';
import {
  buildPostBreadcrumbJsonLd,
  personId,
  serializeJsonLd,
} from '@/lib/jsonLd';
import { metaDescription, postPath } from '@/lib/seo';

// "Published" is the date shown on the post (the author can set it); "modified"
// is the last real edit, never earlier than that date.
function pageDates(page: { createdAt?: string; updatedAt?: string }) {
  const created = page.createdAt ? new Date(page.createdAt) : null;
  const edited = page.updatedAt ? new Date(page.updatedAt) : null;
  const valid = (d: Date | null): d is Date => !!d && !isNaN(d.getTime());
  const publishedTime = valid(created) ? created.toISOString() : undefined;
  const latest = [created, edited]
    .filter(valid)
    .reduce<Date | null>((a, b) => (!a || b > a ? b : a), null);
  return {
    publishedTime,
    modifiedTime: latest ? latest.toISOString() : undefined,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}): Promise<Metadata> {
  const { username, slug } = await params;
  const resolved = await resolvePage(username, slug);

  // notFound() here too, or Next commits to a 200 before the page body runs.
  if (!resolved) notFound();

  const design = resolved.resumeData.design;
  const customFavicon =
    design?.favicon && isOwnS3ImageUrl(design.favicon)
      ? design.favicon
      : undefined;

  const customDomain = await getCachedCustomDomainByUserId(resolved.user_id);
  const canonicalUrl = getCanonicalUrl(username, customDomain, slug);
  const authorUrl = getCanonicalUrl(username, customDomain);
  // Protected pages are never indexed; while locked they reveal nothing.
  const isProtected = !!resolved.page.passwordHash;

  if (await isPageLocked(resolved.page, resolved.user_id)) {
    return {
      title: 'This page is password protected',
      robots: { index: false, follow: false },
      icons: customFavicon ? { icon: customFavicon } : undefined,
      alternates: { canonical: canonicalUrl },
      openGraph: {
        type: 'website',
        title: 'This page is password protected',
        images: [
          {
            url: `${SITE_URL}/${username}/og`,
            width: 1200,
            height: 630,
          },
        ],
      },
      other: {
        'og:logo': customFavicon || `${SITE_URL}/favicon.ico`,
      },
    };
  }

  const { publishedTime, modifiedTime } = pageDates(resolved.page);

  return {
    title: `${resolved.page.title}`,
    ...(isProtected && { robots: { index: false, follow: false } }),
    description: metaDescription(resolved.page.content),
    icons: customFavicon ? { icon: customFavicon } : undefined,
    alternates: {
      canonical: canonicalUrl,
      // The plain-text summary of this person, for AI tools.
      types: { 'text/plain': `${authorUrl}/llms.txt` },
    },
    openGraph: {
      type: 'article',
      ...(publishedTime && { publishedTime }),
      ...(modifiedTime && { modifiedTime }),
      authors: [authorUrl],
      title: `${resolved.page.title}`,
      description: metaDescription(resolved.page.content),
      images: [
        {
          url: `${SITE_URL}/${username}${postPath(slug)}/og`,
          width: 1200,
          height: 630,
          alt: `${resolved.page.title}`,
        },
      ],
    },
    other: {
      'og:logo': customFavicon || `${SITE_URL}/favicon.ico`,
    },
  };
}

export default async function PageDetail({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = await params;
  const resolved = await resolvePage(username, slug);

  if (!resolved) notFound();

  const { user_id, page, resumeData } = resolved;
  const rootClassName = postRootClassName(
    (await headers()).get('host'),
    resumeData.design,
  );
  const view = await getPostViewProps(username, resolved);

  if (await isPageLocked(page, user_id)) {
    return (
      <div data-post-page className={rootClassName}>
        <PageLockScreen
          username={username}
          slug={slug}
          ownerName={view.ownerName}
          avatarUrl={view.avatarUrl}
          statusEmoji={view.statusEmoji}
          profileHref={view.profileHref}
        />
      </div>
    );
  }

  // Counted once the page is shown, so a locked post is not a view.
  const visitorKey = await getVisitorKey();
  after(() =>
    recordPageView(user_id, username.includes('.'), visitorKey, page.slug),
  );

  const stripHtml = (html?: string) =>
    html ? html.replace(/<[^>]*>?/gm, '').trim() : '';
  const customDomain = await getCachedCustomDomainByUserId(user_id);
  const postCanonicalUrl = getCanonicalUrl(username, customDomain, slug);
  const authorCanonicalUrl = getCanonicalUrl(username, customDomain);
  const { publishedTime: published, modifiedTime: modified } = pageDates(page);
  const breadcrumbJsonLd = buildPostBreadcrumbJsonLd({
    authorName: resumeData.header.name,
    authorUrl: authorCanonicalUrl,
    postTitle: page.title || slug,
    postUrl: postCanonicalUrl,
  });
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: page.title,
    description: stripHtml(page.content).slice(0, 200),
    image: page.url || `${SITE_URL}/${username}${postPath(slug)}/og`,
    ...(published && { datePublished: published }),
    ...(modified && { dateModified: modified }),
    author: {
      '@type': 'Person',
      '@id': personId(authorCanonicalUrl),
      name: resumeData.header.name,
      url: authorCanonicalUrl,
    },
    url: postCanonicalUrl,
    mainEntityOfPage: postCanonicalUrl,
  };

  return (
    <div data-post-page className={rootClassName}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <PostBody {...view} />
    </div>
  );
}
