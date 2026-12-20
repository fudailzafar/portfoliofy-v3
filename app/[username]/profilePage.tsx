import { notFound, redirect } from 'next/navigation';
import { PrintResumeWrapper } from '@/app/[username]/_components/resume/PrintResumeWrapper';
import { FullResume } from '@/app/[username]/_components/resume/FullResume';
import { Metadata } from 'next';
import { getUserData } from './utils';
import { toOwnerResume, toPublicResume } from '@/lib/server/pagePasswords';
import {
  getOptimizedImageUrl,
  isOwnS3ImageUrl,
  getCanonicalUrl,
} from '@/lib/utils';
import { getCachedCustomDomainByUserId } from '@/lib/server/cachedFunctions';
import { auth } from '@/auth';
import dynamic from 'next/dynamic';
import { after } from 'next/server';
import { recordPageView } from '@/lib/server/dbActions';
import { getVisitorKey } from '@/lib/server/visitorKey';
import { ProfileUrlProvider } from '@/lib/ProfileUrlContext';
import { SITE_URL, classifyHost } from '@/lib/site';
import { buildProfileJsonLd, serializeJsonLd } from '@/lib/jsonLd';
import {
  isTabShown,
  metaDescription,
  profileTitle,
  tabPath,
  type ProfileTab,
} from '@/lib/seo';

const EditProfileDialog = dynamic(() =>
  import('@/app/[username]/_components/resume/editing/EditProfileDialog').then(
    (mod) => mod.EditProfileDialog,
  ),
);

const LiveResumeWrapper = dynamic(() =>
  import('@/app/[username]/_components/resume/LiveResumeWrapper').then(
    (mod) => mod.LiveResumeWrapper,
  ),
);
/**
 * Where the profile lives on the host being served: under /{username} on
 * portfoliofy.site, at the root on a subdomain or custom domain.
 */
export async function getProfileBasePath(username: string): Promise<string> {
  const headersList = await import('next/headers').then((m) => m.headers());
  const isSubdomainView =
    classifyHost(headersList.get('host')).kind === 'subdomain';
  return username.includes('.') || isSubdomainView ? '' : `/${username}`;
}

export async function profileMetadata(
  username: string,
  requestedTab: ProfileTab,
): Promise<Metadata> {
  const { user_id, resume } = await getUserData(username);

  if (!user_id) {
    notFound();
  }

  if (!resume?.resumeData || resume.status !== 'live') {
    return {
      title: 'Resume Not Found | Portfoliofy',
      description: 'This resume could not be found on Portfoliofy',
    };
  }

  const { header } = resume.resumeData;
  // A tab with nothing to show redirects to the profile, so describe About.
  const tab = isTabShown(requestedTab, resume.resumeData)
    ? requestedTab
    : 'about';
  const description = metaDescription(
    resume.resumeData.summary,
    header.shortAbout,
  );
  const title =
    tab === 'writing'
      ? `Writing by ${header.name}`
      : tab === 'gallery'
        ? `Gallery by ${header.name}`
        : profileTitle(header);

  const design = resume.resumeData.design;
  const customOgImage =
    design?.ogImage && isOwnS3ImageUrl(design.ogImage)
      ? design.ogImage
      : undefined;
  const customFavicon =
    design?.favicon && isOwnS3ImageUrl(design.favicon)
      ? design.favicon
      : undefined;

  const customDomain = await getCachedCustomDomainByUserId(user_id);
  const profileUrl = getCanonicalUrl(username, customDomain);
  const canonicalUrl = `${profileUrl}${tabPath(tab)}`;

  return {
    title,
    description,
    icons: customFavicon ? { icon: customFavicon } : undefined,
    alternates: {
      canonical: canonicalUrl,
      // The plain-text summary of this person, for AI tools.
      types: { 'text/plain': `${profileUrl}/llms.txt` },
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      title,
      description,
      images: [
        {
          // On a custom domain the image is served from that domain too.
          url: customOgImage || `${profileUrl}/og`,
          width: 1200,
          height: 630,
          alt: `${resume.resumeData.header.name}'s profile`,
        },
      ],
    },
    other: {
      'og:logo': customFavicon || `${SITE_URL}/favicon.ico`,
    },
  };
}

export async function ProfileTabPage({
  username,
  tab,
}: {
  username: string;
  tab: ProfileTab;
}) {
  const { user_id, resume, userProfile } = await getUserData(username);
  const session = await auth();
  const userId = session?.user?.id;

  if (!user_id) {
    notFound();
  }

  if (!resume?.resumeData || resume.status !== 'live')
    redirect(`/?idNotFound=${user_id}`);

  if (!isTabShown(tab, resume.resumeData)) {
    // The owner turned the tab off, or it has nothing to show yet.
    redirect((await getProfileBasePath(username)) || '/');
  }
  const initialTab = tab;
  const visitorKey = await getVisitorKey();
  after(() => recordPageView(user_id, username.includes('.'), visitorKey));

  const rawProfilePicture = userProfile?.avatarUrl || userProfile?.image;
  const profilePicture = getOptimizedImageUrl(rawProfilePicture) || '';

  const customDomain = await getCachedCustomDomainByUserId(user_id);
  const canonicalUrl = getCanonicalUrl(username, customDomain);

  const publicResume = toPublicResume(resume.resumeData);
  const jsonLd = buildProfileJsonLd({
    resume: publicResume,
    url: canonicalUrl,
    image: profilePicture || undefined,
    dateCreated: userProfile?.createdAt,
    dateModified: resume.updatedAt,
  });

  const headersList = await import('next/headers').then((m) => m.headers());
  const isSubdomainView =
    classifyHost(headersList.get('host')).kind === 'subdomain';

  const isPersonalDomainView = username.includes('.') || isSubdomainView;
  const isOwner = userId === user_id && !isPersonalDomainView;
  // The owner's theme and font are for their own domain, not portfoliofy.site.
  const applyTheme = classifyHost(headersList.get('host')).kind !== 'main';
  // Locked pages reach visitors as stubs; only the owner gets their content.
  const ownerResume = toOwnerResume(resume.resumeData);

  return (
    <ProfileUrlProvider isPersonalDomainView={isPersonalDomainView}>
      <div className="flex min-h-screen flex-col font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
        {/* Standard UI visible only on screen */}
        <div className="flex flex-1 flex-col print:hidden">
          {isOwner && ownerResume && (
            <EditProfileDialog
              resume={ownerResume}
              username={username}
              picture={profilePicture}
              createdAt={userProfile?.createdAt}
            />
          )}

          {isOwner ? (
            <LiveResumeWrapper
              initialResume={ownerResume}
              profilePicture={profilePicture}
              isOwner={true}
              userProfile={userProfile || undefined}
              applyTheme={applyTheme}
              username={username}
              initialTab={initialTab}
              profileUrl={canonicalUrl}
            />
          ) : (
            <div
              className={`flex flex-1 flex-col bg-theme-bg ${
                applyTheme
                  ? `${
                      resume?.resumeData?.design?.typography === 'serif'
                        ? 'font-serif'
                        : resume?.resumeData?.design?.typography === 'mono'
                          ? 'font-mono'
                          : 'font-sans'
                    } typography-${resume?.resumeData?.design?.typography || 'sans'} theme-${resume?.resumeData?.design?.theme || 'default'}`
                  : 'theme-default typography-sans font-sans'
              }`}
            >
              <FullResume
                resume={publicResume as any}
                profilePicture={profilePicture}
                isOwner={false}
                userProfile={userProfile || undefined}
                username={username}
                hideSocialFeatures={
                  isPersonalDomainView &&
                  !!resume?.resumeData?.design?.hideSocialFeatures
                }
                isPersonalDomainView={isPersonalDomainView}
                initialTab={initialTab}
                profileUrl={canonicalUrl}
              />
            </div>
          )}
        </div>

        {/* Print-only layout */}
        <PrintResumeWrapper
          resume={userId === user_id ? ownerResume : publicResume}
          isOwner={userId === user_id}
        />
      </div>
    </ProfileUrlProvider>
  );
}
