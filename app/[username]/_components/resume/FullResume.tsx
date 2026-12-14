'use client';

import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
} from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ResumeData } from '@/lib/server/dbActions';
import { UserProfile } from '@/lib/server/cachedFunctions';
import { sortByDateDesc } from '@/lib/resume';
import { Education } from './preview/Education';
import { Header } from './preview/Header';
import { Awards } from './preview/Awards';
import { Certifications } from './preview/Certifications';
import { Skills } from './preview/Skills';
import { Summary } from './preview/Summary';
import { WorkExperience } from './preview/WorkExperience';
import { SideProjects } from './preview/SideProjects';
import { Speaking } from './preview/Speaking';
import { Writing } from './preview/Writing';
import { Exhibitions } from './preview/Exhibitions';
import { Projects } from './preview/Projects';
import { Showcase } from './preview/Showcase';
import { Contact } from './preview/Contact';
import { Features } from './preview/Features';
import { Volunteering } from './preview/Volunteering';
import { EmptyProfileState } from './preview/EmptyProfileState';
import { PublicEmptyProfileState } from './preview/PublicEmptyProfileState';
import { PublicWritingList } from './preview/PublicWritingList';
import { PublicGallery } from './preview/PublicGallery';
import { normalizeSectionOrder } from '@/lib/resume';
import { tap } from '@/lib/haptics';
import { MediaLinksProvider } from '@/lib/MediaLinksContext';
import { mediaLinkIndex, parseMediaPath } from '@/lib/mediaLinks';
import { tabPath, visibleTabs, type ProfileTab } from '@/lib/seo';
import { ResumePagesProvider } from '@/lib/ResumePagesContext';

// Snappy spring for the sliding tab underline.
const TAB_SPRING = { type: 'spring', stiffness: 700, damping: 50 } as const;

const TAB_LABELS: Record<ProfileTab, string> = {
  about: 'About',
  writing: 'Writing',
  gallery: 'Gallery',
};

const SECTION_COMPONENTS: Record<string, React.FC<any>> = {
  work: WorkExperience,
  side_projects: SideProjects,
  speaking: Speaking,
  writing: Writing,
  exhibitions: Exhibitions,
  features: Features,
  volunteering: Volunteering,
  awards: Awards,
  certifications: Certifications,
  projects: Projects,
  showcase: Showcase,
  education: Education,
  contact: Contact,
  skills: Skills,
};

export const FullResume = ({
  resume,
  profilePicture,
  isOwner,
  userProfile,
  username,
  hideSocialFeatures = false,
  isPersonalDomainView = false,
  initialTab = 'about',
  profileUrl,
}: {
  resume: ResumeData;
  profilePicture?: string;
  isOwner?: boolean;
  userProfile?: UserProfile;
  username: string;
  hideSocialFeatures?: boolean;
  isPersonalDomainView?: boolean;
  initialTab?: ProfileTab;
  // The profile's main address, for copied media links.
  profileUrl?: string;
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const order = normalizeSectionOrder(resume.sectionOrder);

  const tabBarRef = useRef<HTMLDivElement>(null);
  const pendingScrollAnchorRef = useRef<number | null>(null);

  // Each tab has its own address: /writing and /gallery under the profile.
  // On a subdomain or custom domain the profile is the root of the host.
  const profileBase = isPersonalDomainView ? '' : `/${username}`;

  const handleTabChange = (tab: ProfileTab) => {
    if (tab === activeTab) return;
    tap();
    const url = new URL(window.location.href);
    url.pathname = `${profileBase}${tabPath(tab)}` || '/';
    url.search = '';
    // Pushed, so Back returns to the tab the visitor came from.
    window.history.pushState(null, '', url);
    if (tabBarRef.current) {
      pendingScrollAnchorRef.current =
        tabBarRef.current.getBoundingClientRect().top;
    }
    setActiveTab(tab);
  };

  // Back and Forward move between tabs without reloading the profile. An
  // address that isn't one of the profile's own is left alone.
  const pathname = usePathname();
  useEffect(() => {
    const current = pathname.replace(/\/$/, '') || '/';
    const tabAt = (tab: ProfileTab) => {
      const paths = [
        `${profileBase}${tabPath(tab)}` || '/',
        `/${username}${tabPath(tab)}`,
      ];
      return paths.includes(current);
    };
    const match = (['about', 'writing', 'gallery'] as const).find(tabAt);
    if (match) {
      setActiveTab(match);
      return;
    }
    // A photo or video's link opens on the tab that has it.
    const media = parseMediaPath(current);
    const tab = media && mediaLinkIndex(resume).get(media.id)?.tab;
    if (tab) setActiveTab(tab);
  }, [pathname, profileBase, username, resume]);

  // Keeps the tab bar where it was on screen when the content height changes.
  // Runs on switch and again after the exit animation, so it keeps the ref.
  const correctScrollAnchor = useCallback(() => {
    if (pendingScrollAnchorRef.current === null || !tabBarRef.current) return;
    const newTop = tabBarRef.current.getBoundingClientRect().top;
    const delta = newTop - pendingScrollAnchorRef.current;
    if (delta !== 0) {
      window.scrollBy(0, delta);
    }
  }, []);

  useLayoutEffect(() => {
    correctScrollAnchor();
  }, [activeTab, correctScrollAnchor]);

  const sortedWork = sortByDateDesc(resume.workExperience);
  const sortedSideProjects = sortByDateDesc(resume.sideProjects);
  const sortedSpeaking = sortByDateDesc(resume.speaking);
  const sortedWriting = sortByDateDesc(resume.writing);
  const sortedExhibitions = sortByDateDesc(resume.exhibitions);
  const sortedFeatures = sortByDateDesc(resume.features);
  const sortedVolunteering = sortByDateDesc(resume.volunteering);
  const sortedProjects = sortByDateDesc(resume.projects);
  const sortedEducation = sortByDateDesc(resume.education);
  const sortedAwards = sortByDateDesc(resume.awards);
  const sortedCertifications = sortByDateDesc(resume.certifications);

  const isEmptyProfile =
    (!resume.summary || resume.summary.trim() === '') &&
    resume.workExperience.length === 0 &&
    resume.sideProjects.length === 0 &&
    resume.projects.length === 0 &&
    (resume.showcase || []).length === 0 &&
    (!resume.header?.skills || resume.header.skills.length === 0) &&
    resume.education.length === 0 &&
    resume.volunteering.length === 0 &&
    resume.speaking.length === 0 &&
    resume.features.length === 0 &&
    resume.awards.length === 0 &&
    resume.certifications.length === 0 &&
    (!resume.contacts || resume.contacts.length === 0);

  const getSectionProps = (sectionId: string) => {
    switch (sectionId) {
      case 'work':
        return { work: sortedWork };
      case 'side_projects':
        return { sideProjects: sortedSideProjects };
      case 'speaking':
        return { speaking: sortedSpeaking };
      case 'writing':
        return { writing: sortedWriting };
      case 'exhibitions':
        return { exhibitions: sortedExhibitions };
      case 'features':
        return { features: sortedFeatures };
      case 'volunteering':
        return { volunteering: sortedVolunteering };
      case 'awards':
        return { awards: sortedAwards };
      case 'certifications':
        return { certifications: sortedCertifications };
      case 'projects':
        return { projects: sortedProjects };
      case 'showcase':
        return { showcase: sortByDateDesc(resume.showcase) };
      case 'education':
        return { educations: sortedEducation };
      case 'contact':
        return { contacts: resume?.contacts };
      case 'skills':
        return { skills: resume?.header?.skills };
      default:
        return {};
    }
  };

  const tabs = visibleTabs(resume);

  // Must match Summary.tsx's own emptiness check.
  const hasSummary = !(
    !resume.summary ||
    resume.summary === '' ||
    resume.summary === '<p></p>'
  );

  // Fall back to About if the selected tab disappears.
  const isActiveTabShown = tabs.includes(activeTab);
  useEffect(() => {
    if (!isActiveTabShown) setActiveTab('about');
  }, [isActiveTabShown]);

  return (
    <ResumePagesProvider pages={resume.pages || []}>
      <MediaLinksProvider
        resume={resume}
        profileBase={profileBase}
        profileUrl={profileUrl}
      >
        {/* Page insets: 24px sides on phones, 48px up to 636px, and
          top spacing that grows with the viewport until it caps at 72px. */}
        <section
          className="mx-auto mb-24 mt-6 w-full max-w-[540px] space-y-8 bg-theme-bg px-6 min-[481px]:mt-12 min-[481px]:px-12 min-[637px]:mt-[calc(50vw-270px)] min-[637px]:px-0 min-[685px]:mb-[72px] min-[685px]:mt-[72px] print:my-8 print:space-y-4"
          aria-label="Resume Content"
        >
          <Header
            header={resume.header}
            picture={profilePicture}
            isOwner={isOwner}
            userProfile={userProfile}
            hideSocialFeatures={hideSocialFeatures}
          />

          {tabs.length > 1 ? (
            <div
              ref={tabBarRef}
              className="flex w-full items-center gap-6 pt-1 print:hidden"
            >
              {tabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => handleTabChange(tab)}
                  className={`relative h-8 text-sm leading-8 ${
                    activeTab === tab
                      ? 'text-theme-primary'
                      : 'text-theme-muted'
                  }`}
                >
                  {TAB_LABELS[tab]}
                  {activeTab === tab && (
                    <motion.div
                      layoutId="publicProfileTabIndicator"
                      transition={TAB_SPRING}
                      className="absolute -bottom-px left-0 right-0 h-px bg-theme-primary"
                    />
                  )}
                </button>
              ))}
            </div>
          ) : hasSummary ? (
            <div className="flex w-full items-center gap-6 pt-1 print:hidden">
              <span className="h-8 text-sm leading-8 text-theme-primary">
                About
              </span>
            </div>
          ) : null}

          <AnimatePresence
            mode="wait"
            onExitComplete={() => {
              correctScrollAnchor();
              pendingScrollAnchorRef.current = null;
            }}
          >
            {activeTab === 'about' ? (
              <motion.div
                key="about"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="flex flex-col gap-6"
              >
                <Summary summary={resume.summary} />

                {isOwner && isEmptyProfile && <EmptyProfileState />}
                {!isOwner && isEmptyProfile && (
                  <PublicEmptyProfileState name={resume.header.name} />
                )}

                {order.map((sectionId) => {
                  const Component = SECTION_COMPONENTS[sectionId];
                  if (!Component) return null;
                  return (
                    <Component
                      key={sectionId}
                      {...getSectionProps(sectionId)}
                    />
                  );
                })}
              </motion.div>
            ) : activeTab === 'writing' ? (
              <motion.div
                key="writing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <PublicWritingList
                  resume={resume}
                  username={username}
                  isPersonalDomainView={isPersonalDomainView}
                />
              </motion.div>
            ) : (
              <motion.div
                key="gallery"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <PublicGallery photos={resume.gallery} />
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </MediaLinksProvider>
    </ResumePagesProvider>
  );
};
