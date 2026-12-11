import {
  getCustomDomainByUserId,
  getResume,
  getUsernameById,
} from './dbActions';
import { getRedis } from './rateLimit';
import { getAllPageAttachments, type ResumeDataSchemaType } from '@/lib/resume';
import { getCanonicalUrl } from '@/lib/utils';
import { postPath, tabPath, visibleTabs } from '@/lib/seo';

// IndexNow tells Bing, Copilot, ChatGPT search, Yandex and others that a URL
// changed. Google doesn't take pings; it rereads the sitemap's lastmod.
const ENDPOINT = 'https://api.indexnow.org/indexnow';
// Each URL is pinged at most this often, so ten saves in one sitting send one
// ping and someone who edits daily is still recrawled daily.
const PING_INTERVAL_S = 6 * 60 * 60;
// Served on every host, so each custom domain proves it owns its URLs.
export const INDEXNOW_KEY_PATH = '/indexnow-key.txt';

/** The profile and its tabs, plus each public post edited at or after `since`. */
export function changedUrls(
  baseUrl: string,
  resumeData: ResumeDataSchemaType,
  since: Date,
): string[] {
  const editedPosts = getAllPageAttachments(resumeData)
    .filter((p) => p.updatedAt && new Date(p.updatedAt) >= since)
    .map((p) => `${baseUrl}${postPath(p.slug as string)}`);
  const tabs = visibleTabs(resumeData)
    .filter((tab) => tab !== 'about')
    .map((tab) => `${baseUrl}${tabPath(tab)}`);
  return [baseUrl, ...tabs, ...editedPosts];
}

const pingKey = (url: string) => `indexnow:${url}`;

// Keeps the URLs not pinged within the interval and marks them as pinged.
// Without Redis every URL passes; saves are rate-limited anyway.
async function dueForPing(urls: string[]): Promise<string[]> {
  const redis = getRedis();
  if (!redis) return urls;
  const claimed = await Promise.all(
    urls.map((url) =>
      redis.set(pingKey(url), 1, { nx: true, ex: PING_INTERVAL_S }),
    ),
  );
  return urls.filter((_, i) => claimed[i] === 'OK');
}

/**
 * Pings IndexNow with a live profile's URLs that changed in a save that
 * started at `since`. Best-effort: never throws, so a save never fails on it.
 */
export async function notifySearchEngines(
  userId: string,
  since: Date,
): Promise<void> {
  const key = process.env.INDEXNOW_KEY;
  if (!key) return;

  try {
    const [resume, username, customDomain] = await Promise.all([
      getResume(userId),
      getUsernameById(userId),
      getCustomDomainByUserId(userId),
    ]);
    if (!username || resume?.status !== 'live' || !resume.resumeData) return;

    const baseUrl = getCanonicalUrl(username, customDomain);
    const urlList = await dueForPing(
      changedUrls(baseUrl, resume.resumeData, since),
    );
    if (urlList.length === 0) return;

    const host = new URL(baseUrl).hostname;
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host,
        key,
        keyLocation: `https://${host}${INDEXNOW_KEY_PATH}`,
        urlList,
      }),
    }).catch(() => null);
    if (!res?.ok) {
      // Unmark them, so the next save tries again instead of waiting 6 hours.
      await getRedis()?.del(...urlList.map(pingKey));
      console.warn(`IndexNow ping failed: ${res?.status ?? 'no response'}`);
    }
  } catch (error) {
    console.error('IndexNow ping failed:', error);
  }
}
