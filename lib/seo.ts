import type { ResumeDataSchemaType } from './resume';

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
};

// Plain text from the editor's HTML. Entities are decoded because Next
// escapes the description again; "R&amp;D" would otherwise show in results.
const stripHtml = (html?: string) =>
  html
    ? html
        .replace(/<[^>]*>?/gm, ' ')
        .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (e) => ENTITIES[e])
    : '';

// Search results cut descriptions at about 155 characters, so a longer one is
// shortened at a word boundary instead of mid-word.
const DESCRIPTION_MAX = 155;

/** Plain text from HTML, collapsed to one line and kept under 155 characters. */
export function metaDescription(html?: string, fallback?: string): string {
  const text = stripHtml(html).replace(/\s+/g, ' ').trim() || fallback || '';
  if (text.length <= DESCRIPTION_MAX) return text;
  const cut = text.slice(0, DESCRIPTION_MAX - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.–—-]+$/, '')}…`;
}

/** The name, then the line under it on the profile: "Role in Place". */
export function profileTitle(header: ResumeDataSchemaType['header']): string {
  const subtitle = [
    header.shortAbout,
    header.location
      ? header.shortAbout
        ? `in ${header.location}`
        : header.location
      : '',
  ]
    .filter(Boolean)
    .join(' ');
  return subtitle ? `${header.name} · ${subtitle}` : header.name;
}

export type ProfileTab = 'about' | 'writing' | 'gallery';

// Each tab has its own address under the profile: /writing and /gallery.
// Posts live under Writing, at /writing/<slug>.
export const tabPath = (tab: ProfileTab): string =>
  tab === 'about' ? '' : `/${tab}`;
export const postPath = (slug: string): string => `/writing/${slug}`;

// The retired ?tab=writing and ?tab=gallery addresses, redirected to the paths.
export const parseLegacyTab = (
  tab?: string | string[],
): ProfileTab | undefined =>
  tab === 'writing' || tab === 'gallery' ? tab : undefined;

/** The tabs a profile shows: About, then Writing and Gallery when they have something. */
export function visibleTabs(
  resumeData: Pick<ResumeDataSchemaType, 'preferences' | 'pages' | 'gallery'>,
): ProfileTab[] {
  const tabs: ProfileTab[] = ['about'];
  if (
    resumeData.preferences?.writingEnabled !== false &&
    (resumeData.pages || []).some((p) => !p.hidden && !p.isBlurred)
  ) {
    tabs.push('writing');
  }
  if (
    resumeData.preferences?.galleryEnabled === true &&
    (resumeData.gallery || []).some((p) => !p.hidden)
  ) {
    tabs.push('gallery');
  }
  return tabs;
}

/** Whether the profile shows this tab. A tab the owner turned off, or that has nothing in it, has no page. */
export const isTabShown = (
  tab: ProfileTab,
  resumeData: Parameters<typeof visibleTabs>[0],
): boolean => visibleTabs(resumeData).includes(tab);
