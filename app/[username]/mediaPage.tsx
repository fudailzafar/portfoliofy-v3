import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { getUserData } from './utils';
import { getCachedCustomDomainByUserId } from '@/lib/server/cachedFunctions';
import {
  ProfileTabPage,
  getProfileBasePath,
  profileMetadata,
} from './profilePage';
import { toPublicResume } from '@/lib/server/pagePasswords';
import { mediaLinkIndex, type MediaLink } from '@/lib/mediaLinks';
import { metaDescription } from '@/lib/seo';
import { SITE_URL } from '@/lib/site';
import {
  getCanonicalUrl,
  getOptimizedImageUrl,
  isOwnS3ImageUrl,
} from '@/lib/utils';

// A photo or video's own address. It opens the profile with the lightbox on
// that item (the lightbox reads the address), so the page here only decides
// whether the address is good: right item, current section and title.

type MediaRequest = {
  username: string;
  // The address under the profile that was asked for, e.g. /work/acme/<id>.
  path: string;
  id: string;
};

async function lookUp({ username, id }: MediaRequest) {
  const { user_id, resume } = await getUserData(username);
  if (!user_id) notFound();
  if (!resume?.resumeData) redirect(`/?idNotFound=${user_id}`);
  const link = mediaLinkIndex(toPublicResume(resume.resumeData)).get(id);
  return { user_id, resume, link };
}

// What is wrong with the address, if anything, as the redirect to send.
async function checkAddress(request: MediaRequest) {
  const { link } = await lookUp(request);
  const base = await getProfileBasePath(request.username);
  // Gone, hidden, or never existed: the profile is the best place to land.
  if (!link) redirect(base || '/');
  // Right media, stale section or title: its current address.
  if (link.path !== request.path) permanentRedirect(`${base}${link.path}`);
  return link;
}

// The preview image, through the image optimizer: originals can be 5MB, and
// chat apps skip previews that large.
function previewImage(link: MediaLink): string | undefined {
  const source = link.type === 'video' ? link.poster : link.url;
  if (!source || !isOwnS3ImageUrl(source) || /\.svg(\?|$)/i.test(source)) {
    return undefined;
  }
  const url = getOptimizedImageUrl(source) || source;
  return `${SITE_URL}/_next/image?url=${encodeURIComponent(url)}&w=1200&q=75`;
}

export async function mediaMetadata(request: MediaRequest): Promise<Metadata> {
  const { user_id, resume, link } = await lookUp(request);
  if (!link) return {};
  // Canonical stays the profile tab: one page per photo is not worth indexing.
  const base = await profileMetadata(request.username, link.tab);
  const header = resume.resumeData?.header;
  const kind = link.type === 'video' ? 'Video' : 'Photo';
  const title = link.title
    ? `${link.title} · ${header?.name}`
    : `${kind} by ${header?.name}`;
  const description =
    link.description ||
    metaDescription(resume.resumeData?.summary, header?.shortAbout);
  const image = previewImage(link);
  // Shared as the photo's own link, on the profile's main address.
  const customDomain = await getCachedCustomDomainByUserId(user_id);
  const url = `${getCanonicalUrl(request.username, customDomain)}${link.path}`;

  return {
    ...base,
    title,
    description,
    openGraph: {
      ...base.openGraph,
      url,
      title,
      description,
      ...(image && {
        images: [
          {
            url: image,
            ...(link.width && link.height
              ? {
                  width: 1200,
                  height: Math.round((1200 * link.height) / link.width),
                }
              : {}),
            alt: link.description || title,
          },
        ],
      }),
    },
    twitter: { card: image ? 'summary_large_image' : 'summary' },
  };
}

export async function MediaLinkPage(request: MediaRequest) {
  const link = await checkAddress(request);
  return <ProfileTabPage username={request.username} tab={link.tab} />;
}
