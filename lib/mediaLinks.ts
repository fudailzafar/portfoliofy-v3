import type { AttachmentSchemaType, ResumeDataSchemaType } from './resume';

// Every photo and video on a profile has an address of its own:
//   /gallery/<id>                     a Gallery photo
//   /<section>/<title>/<id>           media attached to an item in a section
// Only the id decides what opens; the section and title are there to read.
// If either is stale, the visitor is sent to the current address.

type MediaItem = { title: string; attachments: AttachmentSchemaType[] };

// Resume sections whose items carry media. `path` is the address segment: the
// writing section is `articles`, since /writing/<slug> belongs to posts.
const SECTIONS: {
  path: string;
  items: (data: ResumeDataSchemaType) => MediaItem[];
}[] = (() => {
  const of = <
    T extends { hidden?: boolean; attachments?: AttachmentSchemaType[] },
  >(
    list: T[] | undefined,
    title: (item: T) => string | undefined,
  ): MediaItem[] =>
    (list || [])
      .filter((item) => !item.hidden)
      .map((item) => ({
        title: title(item) || '',
        attachments: item.attachments || [],
      }));
  return [
    { path: 'work', items: (d) => of(d.workExperience, (i) => i.company) },
    { path: 'education', items: (d) => of(d.education, (i) => i.school) },
    { path: 'projects', items: (d) => of(d.projects, (i) => i.title) },
    { path: 'showcase', items: (d) => of(d.showcase, () => '') },
    { path: 'side-projects', items: (d) => of(d.sideProjects, (i) => i.title) },
    { path: 'speaking', items: (d) => of(d.speaking, (i) => i.title) },
    { path: 'articles', items: (d) => of(d.writing, (i) => i.title) },
    { path: 'exhibitions', items: (d) => of(d.exhibitions, (i) => i.title) },
    { path: 'features', items: (d) => of(d.features, (i) => i.title) },
    {
      path: 'volunteering',
      items: (d) => of(d.volunteering, (i) => i.organization),
    },
    { path: 'awards', items: (d) => of(d.awards, (i) => i.title) },
    {
      path: 'certifications',
      items: (d) => of(d.certifications, (i) => i.title),
    },
  ];
})();

export const MEDIA_SECTION_PATHS: readonly string[] = SECTIONS.map(
  (s) => s.path,
);

export type MediaLink = {
  id: string;
  type: 'image' | 'video';
  // Which tab the profile opens on.
  tab: 'about' | 'gallery';
  // The address under the profile, with no host or username.
  path: string;
  title: string;
  // Gallery photos have a caption; others an alt text.
  description: string;
  url?: string;
  poster?: string;
  width?: number;
  height?: number;
};

/** A readable address segment from a title. Never empty. */
export function slugSegment(text: string): string {
  const slug = text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return slug || 'item';
}

const isMedia = (
  a: AttachmentSchemaType,
): a is AttachmentSchemaType & {
  type: 'image' | 'video';
} => (a.type === 'image' || a.type === 'video') && !!a.url && !a.hidden;

type PublicView = Pick<
  ResumeDataSchemaType,
  | 'gallery'
  | 'preferences'
  | 'workExperience'
  | 'education'
  | 'projects'
  | 'showcase'
  | 'sideProjects'
  | 'speaking'
  | 'writing'
  | 'exhibitions'
  | 'features'
  | 'volunteering'
  | 'awards'
  | 'certifications'
>;

/**
 * The media a visitor can see, by id. Hidden items and a switched-off Gallery
 * are left out, so their links resolve to nothing. Pass the public resume.
 */
export function mediaLinkIndex(data: PublicView): Map<string, MediaLink> {
  const index = new Map<string, MediaLink>();
  const full = data as ResumeDataSchemaType;

  if (data.preferences?.galleryEnabled === true) {
    for (const photo of data.gallery || []) {
      if (!isMedia(photo) || photo.hidden || index.has(photo.id)) continue;
      index.set(photo.id, {
        id: photo.id,
        type: photo.type,
        tab: 'gallery',
        path: `/gallery/${photo.id}`,
        title: photo.caption || photo.alt || '',
        description: photo.caption || photo.alt || '',
        url: photo.url,
        poster: photo.poster,
        width: photo.width,
        height: photo.height,
      });
    }
  }

  for (const section of SECTIONS) {
    for (const item of section.items(full)) {
      const slug = slugSegment(item.title);
      for (const media of item.attachments) {
        if (!isMedia(media) || index.has(media.id)) continue;
        index.set(media.id, {
          id: media.id,
          type: media.type,
          tab: 'about',
          path: `/${section.path}/${slug}/${media.id}`,
          title: item.title,
          description: media.alt || '',
          url: media.url,
          poster: media.poster,
          width: media.width,
          height: media.height,
        });
      }
    }
  }
  return index;
}

/**
 * Splits a media address into its id and the profile it sits under, whatever
 * the host: the last segment of /gallery/<id> or /<section>/<title>/<id>, under
 * an optional /<username>. Null for anything else, such as /writing/<slug> or
 * a tab.
 */
export function parseMediaPath(
  pathname: string,
): { id: string; profilePath: string } | null {
  const parts = pathname.split('/').filter(Boolean);
  for (const offset of [0, 1]) {
    const isGallery =
      parts.length === offset + 2 && parts[offset] === 'gallery';
    const isSection =
      parts.length === offset + 3 &&
      MEDIA_SECTION_PATHS.includes(parts[offset]);
    if (isGallery || isSection) {
      return {
        id: parts[parts.length - 1],
        profilePath:
          `/${parts.slice(0, offset).join('/')}`.replace(/\/$/, '') || '/',
      };
    }
  }
  return null;
}

export const mediaIdFromPath = (pathname: string): string | null =>
  parseMediaPath(pathname)?.id ?? null;
