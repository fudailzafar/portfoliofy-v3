import sql from '@/lib/server/db';
import { getUserData } from '@/app/[username]/utils';
import { estimateReadMinutes, getAllPageAttachments } from '@/lib/resume';
import { SITE_URL } from '@/lib/site';
import { getCanonicalUrl } from '@/lib/utils';
import { postPath, tabPath, visibleTabs } from '@/lib/seo';
import {
  getCachedCustomDomainByUserId,
  getCachedUserIdByUsername,
} from '@/lib/server/cachedFunctions';

function stripHtml(html?: string): string {
  return html ? html.replace(/<[^>]*>?/gm, '').trim() : '';
}

// One line, safe inside a Markdown list item.
function oneLine(text?: string): string {
  return (text || '').replace(/\s+/g, ' ').trim();
}

export async function getMainDomainLlmsTxt(): Promise<string> {
  let profiles = '';
  try {
    const rows = await sql`
      SELECT u.username, r.resume_data as "resumeData"
      FROM users u
      JOIN resumes r ON u.id = r.user_id
      WHERE r.status = 'live'
      ORDER BY u.username
    `;
    for (const row of rows ?? []) {
      const resumeData =
        typeof row.resumeData === 'string'
          ? JSON.parse(row.resumeData)
          : row.resumeData;
      const name = oneLine(resumeData?.header?.name) || row.username;
      const about = oneLine(resumeData?.header?.shortAbout);
      profiles += `- [${name}](${SITE_URL}/${row.username})${about ? `: ${about}` : ''}\n`;
    }
  } catch (error) {
    console.error('Failed to list profiles for llms.txt:', error);
  }

  return `# Portfoliofy

> Portfoliofy is a drag-and-drop portfolio builder for professionals. Each person gets a profile with their work, education and writing, at ${SITE_URL}/{username} or on their own domain.

## How the site is organized

- Profiles: ${SITE_URL}/{username}
- A person's writing: ${SITE_URL}/{username}/writing/{slug}
- A plain-text summary of one person: ${SITE_URL}/{username}/llms.txt
- AI apps can read and edit a person's own profile, with their sign-in, through the MCP server at ${SITE_URL}/api/mcp

## Pages

- [Home](${SITE_URL}): What Portfoliofy is.
- [FAQ](${SITE_URL}/faq): Frequently asked questions about Portfoliofy.
- [Connect an AI app](${SITE_URL}/connect): How to connect Claude, ChatGPT and other AI apps to your profile.
${profiles ? `\n## Profiles\n\n${profiles}` : ''}
## Contact

Support: fudail.zafar@gmail.com
`;
}

// The address search engines treat as this person's own: their custom domain
// if they have one, otherwise portfoliofy.site/{username}. Links in llms.txt
// use it on every host, so the file reached through a subdomain still points
// at the canonical pages.
export async function getCanonicalBaseForUsername(
  username: string,
): Promise<string> {
  const userId = await getCachedUserIdByUsername(username);
  const customDomain = userId
    ? await getCachedCustomDomainByUserId(userId)
    : null;
  return getCanonicalUrl(username, customDomain);
}

// Describes one person: their headline, bio and published writing. Only
// pages the public can read are listed (no drafts, hidden or locked pages).
export async function getUserLlmsTxt(
  identifier: string,
  baseUrl: string,
): Promise<string | null> {
  const { resume } = await getUserData(identifier);
  if (!resume?.resumeData) return null;

  const { header, summary, workExperience, projects, sideProjects } =
    resume.resumeData;
  const bio = stripHtml(summary).slice(0, 300);
  const updated = resume.updatedAt ? new Date(resume.updatedAt) : null;

  let out = `# ${oneLine(header.name)}\n`;
  if (header.shortAbout) out += `\n> ${oneLine(header.shortAbout)}\n`;
  if (bio) out += `\n${bio}\n`;
  out += `\nProfile: ${baseUrl}\n`;
  if (updated && !isNaN(updated.getTime())) {
    out += `Updated: ${updated.toISOString().slice(0, 10)}\n`;
  }

  const work = (workExperience || []).filter((w) => !w.hidden);
  if (work.length > 0) {
    out += `\n## Work\n\n`;
    for (const w of work) {
      const years = [w.start, w.end || 'now'].filter(Boolean).join('–');
      out += `- ${oneLine(w.title)} at ${oneLine(w.company)} (${years})\n`;
    }
  }

  const works = [...(projects || []), ...(sideProjects || [])].filter(
    (p) => !p.hidden && p.title,
  );
  if (works.length > 0) {
    out += `\n## Projects\n\n`;
    for (const p of works) {
      const name = p.link?.startsWith('http')
        ? `[${oneLine(p.title)}](${p.link})`
        : oneLine(p.title);
      const about = oneLine(stripHtml(p.description)).slice(0, 160);
      out += `- ${name}${p.year ? ` (${p.year})` : ''}${about ? `: ${about}` : ''}\n`;
    }
  }

  if (visibleTabs(resume.resumeData).includes('gallery')) {
    const photos = (resume.resumeData.gallery || []).filter((p) => !p.hidden);
    out += `\n## Gallery\n\n[${photos.length} photos and videos](${baseUrl}${tabPath('gallery')})\n`;
    for (const photo of photos.filter((p) => p.caption).slice(0, 50)) {
      out += `- ${oneLine(photo.caption)}\n`;
    }
  }

  const posts = getAllPageAttachments(resume.resumeData)
    .map((p) => ({
      ...p,
      parsedDate: p.createdAt ? new Date(p.createdAt) : null,
    }))
    .sort(
      (a, b) => (b.parsedDate?.getTime() || 0) - (a.parsedDate?.getTime() || 0),
    );

  if (posts.length > 0) {
    out += `\n## Writing\n\n`;
    for (const post of posts) {
      const readTime = `${estimateReadMinutes(post.content || '')} min read`;
      out += `- [${oneLine(post.title) || 'Untitled'}](${baseUrl}${postPath(post.slug as string)}): ${readTime}\n`;
    }
  }

  return out;
}
