import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A Redis that remembers keys, so the 6-hour throttle can be exercised.
const keys = new Set<string>();
const fakeRedis = {
  set: async (key: string, _v: unknown, opts: { nx?: boolean }) => {
    if (opts.nx && keys.has(key)) return null;
    keys.add(key);
    return 'OK';
  },
  del: async (...ks: string[]) => ks.forEach((k) => keys.delete(k)),
};
const page = (slug: string, updatedAt?: string, extra = {}) => ({
  id: slug,
  type: 'page' as const,
  slug,
  updatedAt,
  hidden: false,
  isBlurred: false,
  ...extra,
});

vi.mock('./dbActions', () => ({
  getResume: async () => ({ status: 'live', resumeData: { pages: [] } }),
  getUsernameById: async () => 'ada',
  getCustomDomainByUserId: async () => null,
}));
vi.mock('./rateLimit', () => ({ getRedis: () => fakeRedis }));

import { changedUrls, notifySearchEngines } from './indexNow';

describe('changedUrls', () => {
  const since = new Date('2026-12-10T10:00:00Z');
  const base = 'https://portfoliofy.site/ada';

  it('always includes the profile', () => {
    expect(changedUrls(base, { pages: [] } as any, since)).toEqual([base]);
  });

  it('adds the visible tabs and only public posts edited in this save', () => {
    const resumeData = {
      pages: [
        page('new-post', '2026-12-10T10:00:01Z'),
        page('old-post', '2026-12-01T00:00:00Z'),
        page('draft', '2026-12-10T10:00:01Z', { hidden: true }),
        page('locked', '2026-12-10T10:00:01Z', { passwordHash: 'x' }),
      ],
    } as any;
    expect(changedUrls(base, resumeData, since)).toEqual([
      base,
      `${base}/writing`,
      `${base}/writing/new-post`,
    ]);
  });
});

describe('notifySearchEngines', () => {
  const fetchMock = vi.fn();
  const sentUrls = () =>
    fetchMock.mock.calls.map((c) => JSON.parse(c[1].body).urlList);

  beforeEach(() => {
    keys.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('INDEXNOW_KEY', 'test-key');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('pings a URL once, then skips it until the interval passes', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200 });
    await notifySearchEngines('u1', new Date());
    await notifySearchEngines('u1', new Date());
    expect(sentUrls()).toEqual([['https://portfoliofy.site/ada']]);
  });

  it('tries again on the next save when a ping fails', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 429 });
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200 });
    await notifySearchEngines('u1', new Date());
    await notifySearchEngines('u1', new Date());
    expect(sentUrls()).toHaveLength(2);
  });

  it('does nothing without a key', async () => {
    vi.stubEnv('INDEXNOW_KEY', '');
    await notifySearchEngines('u1', new Date());
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
