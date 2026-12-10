import {
  getResume,
  getUserIdByUsername,
  getUserIdByCustomDomain,
  getCustomDomainByUserId,
} from '@/lib/server/dbActions';
import sql from '@/lib/server/db';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { normalizeUsername } from '@/lib/validation/username';

export interface UserProfile {
  name: string | null;
  email: string | null;
  image: string | null; // Google OAuth photo (fallback)
  customImage?: string | null; // User-uploaded S3 photo (takes priority)
  avatarUrl?: string | null;
  statusEmoji?: string | null;
  statusText?: string | null;
  statusUpdatedAt?: Date | null;
  createdAt?: Date | null;
}

export const getCachedUserProfile = cache(
  async (userId: string): Promise<UserProfile | null> => {
    return unstable_cache(
      async () => {
        try {
          const [row] =
            await sql`SELECT name, email, image, custom_image, status_emoji, status_text, status_updated_at, created_at FROM users WHERE id = ${userId}`;
          if (!row) return null;

          const profile: UserProfile = {
            name: row.name,
            email: row.email,
            image: row.image,
            customImage: row.customImage,
            statusEmoji: row.statusEmoji,
            statusText: row.statusText,
            statusUpdatedAt: row.statusUpdatedAt,
            createdAt: row.createdAt,
          };

          profile.avatarUrl = profile.customImage ?? profile.image ?? undefined;
          return profile;
        } catch (error) {
          console.error('Failed to get cached profile:', error);
          return null;
        }
      },
      [userId],
      {
        tags: ['users', `user-${userId}`],
        revalidate: 86400, // 1 day
      },
    )();
  },
);

export const getCachedResume = cache(async (userId: string) => {
  return unstable_cache(
    async () => {
      return await getResume(userId);
    },
    // Bumped when the cached shape gained updatedAt, so entries saved before
    // that are not read. The tags stay, so saves still refresh it.
    ['resume-v3', userId],
    {
      tags: ['resumes-v2', `resume-v2-${userId}`],
      revalidate: 86400, // 1 day
    },
  )();
});

export const getCachedUserIdByUsername = cache(
  async (username: string): Promise<string | null> => {
    // Normalize the key so casing variants share one cache entry.
    const normalized = normalizeUsername(username);
    // A miss (or a transient DB error, which getUserIdByUsername turns into
    // null) must not be cached, or a valid profile 404s for a day. unstable_cache
    // stores whatever the callback returns, so throw on null and catch outside.
    try {
      return await unstable_cache(
        async () => {
          const id = await getUserIdByUsername(normalized);
          if (!id) throw new Error('username-not-found');
          return id;
        },
        ['user-id-by-username', normalized],
        {
          tags: ['usernames', `username-${normalized}`],
          revalidate: 86400, // 1 day
        },
      )();
    } catch {
      return null;
    }
  },
);

export const getCachedUserIdByCustomDomain = cache(
  async (domain: string): Promise<string | null> => {
    return unstable_cache(
      async () => {
        return await getUserIdByCustomDomain(domain);
      },
      [domain],
      {
        tags: ['domains', `domain-${domain}`],
        revalidate: 86400, // 1 day
      },
    )();
  },
);

// Tagged user-${userId} so /api/domain's revalidateTag clears it.
export const getCachedCustomDomainByUserId = cache(
  async (userId: string): Promise<string | null> => {
    return unstable_cache(
      async () => {
        return await getCustomDomainByUserId(userId);
      },
      [userId],
      {
        tags: ['users', `user-${userId}`],
        revalidate: 86400, // 1 day
      },
    )();
  },
);
