import type { ResumeDataSchemaType } from './resume';
import { plainText } from './plainText';

const stripHtml = plainText;

// JSON for a <script type="application/ld+json"> tag. Escapes the characters
// that could close the tag or break the script, since profiles put user text
// (names, titles, companies) in here.
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

// One stable id for a person, so the profile and their posts name the same
// entity. `url` is the profile's canonical address.
export const personId = (profileUrl: string) => `${profileUrl}#person`;

// BreadcrumbList for a post: the person's profile, then the post. Both are
// already shown on the page (the author link and the title).
export function buildPostBreadcrumbJsonLd({
  authorName,
  authorUrl,
  postTitle,
  postUrl,
}: {
  authorName: string;
  authorUrl: string;
  postTitle: string;
  postUrl: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: authorName, item: authorUrl },
      { '@type': 'ListItem', position: 2, name: postTitle, item: postUrl },
    ],
  };
}

// Google sign-in photos are served at the size in the URL's tail ("=s96-c" is
// a 96px square crop). That is far too small for a search result or an answer
// engine, so the schema asks for 512px. Only the structured data uses this:
// the avatar people see on the page is untouched. Any other URL stays as is.
export function schemaImageUrl(url?: string): string | undefined {
  if (!url) return url;
  return url.replace(
    /^(https:\/\/lh\d\.googleusercontent\.com\/[^?#]*=)s\d+(-c)?$/i,
    '$1s512-c',
  );
}

const isCurrent = (end?: string | null) => !end || /^now$/i.test(end.trim());

const MONTHS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
];

// 1 to 12 from "3", "03", "March" or "Mar"; 0 when blank or unreadable.
const monthNumber = (month?: string): number => {
  const text = (month || '').trim().toLowerCase();
  const number = parseInt(text, 10);
  if (number >= 1 && number <= 12) return number;
  return MONTHS.indexOf(text.slice(0, 3)) + 1;
};

// Sorts by start, year then month. An unreadable year counts as oldest.
const startOf = (w: { start?: string; startMonth?: string }): number =>
  (parseInt(w.start || '', 10) || 0) * 100 + monthNumber(w.startMonth);

// schema.org ProfilePage for a public profile, so search engines and agents
// read it as one person. Uses only what the profile shows: hidden entries
// and hidden contacts stay out.
export function buildProfileJsonLd({
  resume,
  url,
  image,
  dateCreated,
  dateModified,
}: {
  resume: ResumeDataSchemaType;
  url: string;
  image?: string;
  dateCreated?: string | Date | null;
  dateModified?: string | Date | null;
}) {
  const { header } = resume;
  const contacts = (resume.contacts || []).filter((c) => !c.hidden);
  const work = (resume.workExperience || []).filter((w) => !w.hidden);
  const education = (resume.education || []).filter((e) => !e.hidden);

  const sameAs = contacts
    .filter(
      (c) =>
        c.platform?.toLowerCase() !== 'email' && c.link?.startsWith('http'),
    )
    .map((c) => c.link);
  const email = contacts
    .find((c) => c.platform?.toLowerCase() === 'email')
    ?.link?.replace(/^mailto:/i, '');

  const worksFor = work
    .filter((w) => isCurrent(w.end))
    .map((w) => ({
      '@type': 'Organization',
      name: w.company,
      ...(w.link?.startsWith('http') && { url: w.link }),
    }));
  const alumniOf = education.map((e) => ({
    '@type': 'EducationalOrganization',
    name: e.school,
    ...(e.link?.startsWith('http') && { url: e.link }),
  }));
  // Several roles can be current. The one that started last is the job title;
  // on a tie, the one listed first.
  const currentRole = work
    .filter((w) => isCurrent(w.end))
    .reduce<
      (typeof work)[number] | undefined
    >((latest, w) => (!latest || startOf(w) > startOf(latest) ? w : latest), undefined)?.title;

  const person = {
    '@type': 'Person',
    '@id': personId(url),
    name: header.name,
    url,
    ...(image && { image: schemaImageUrl(image) }),
    ...(header.shortAbout && { description: header.shortAbout }),
    ...(currentRole && { jobTitle: currentRole }),
    ...(header.location && {
      homeLocation: { '@type': 'Place', name: header.location },
    }),
    ...(email && { email }),
    ...(worksFor.length > 0 && { worksFor }),
    ...(alumniOf.length > 0 && { alumniOf }),
    ...(header.skills?.length > 0 && { knowsAbout: header.skills }),
    ...(sameAs.length > 0 && { sameAs }),
  };

  // Projects and side projects, so agents can name this person's work.
  const works = [...(resume.projects || []), ...(resume.sideProjects || [])]
    .filter((p) => !p.hidden && p.title)
    .map((p) => {
      const description = stripHtml(p.description);
      const image = p.attachments?.find((a) => a.type === 'image')?.url;
      return {
        '@type': 'CreativeWork',
        name: p.title,
        creator: { '@id': personId(url) },
        // The year picker also offers "Ongoing", which is not a date.
        ...(/^\d{4}$/.test(p.year || '') && { dateCreated: p.year }),
        ...(description && { description }),
        ...(p.link?.startsWith('http') && { url: p.link }),
        ...(image && { image }),
      };
    });

  const summary = stripHtml(resume.summary);
  const created = dateCreated ? new Date(dateCreated) : null;
  const modified = dateModified ? new Date(dateModified) : null;

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url,
    ...(summary && { description: summary }),
    ...(created &&
      !isNaN(created.getTime()) && { dateCreated: created.toISOString() }),
    ...(modified &&
      !isNaN(modified.getTime()) && { dateModified: modified.toISOString() }),
    // Tells search engines which picture to show for the page. Only when the
    // profile actually displays it.
    ...(person.image &&
      !resume.design?.hideSocialFeatures && {
        primaryImageOfPage: {
          '@type': 'ImageObject',
          contentUrl: person.image,
          url: person.image,
        },
      }),
    mainEntity: person,
    ...(works.length > 0 && { hasPart: works }),
  };
}
