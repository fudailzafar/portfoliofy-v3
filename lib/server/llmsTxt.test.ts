import { beforeEach, describe, expect, it, vi } from 'vitest';

const getUserData = vi.fn();

vi.mock('@/lib/server/db', () => ({ default: vi.fn() }));
vi.mock('@/app/[username]/utils', () => ({
  getUserData: (...args: unknown[]) => getUserData(...args),
}));
vi.mock('@/lib/server/cachedFunctions', () => ({
  getCachedCustomDomainByUserId: vi.fn(),
  getCachedUserIdByUsername: vi.fn(),
}));

import { getUserLlmsTxt } from './llmsTxt';

const profile = (resumeData: object) =>
  getUserData.mockResolvedValue({
    resume: { resumeData, updatedAt: '2026-12-01T00:00:00Z' },
  });

const base = { header: { name: 'Ada', shortAbout: 'Engineer' } };

describe('getUserLlmsTxt', () => {
  beforeEach(() => getUserData.mockReset());

  it('keeps About paragraphs apart', async () => {
    profile({ ...base, summary: '<p>I run SF.</p><p>Ranked it.</p>' });
    const out = await getUserLlmsTxt('ada', 'https://x.test/ada');
    expect(out).toContain('I run SF. Ranked it.');
    expect(out).not.toContain('SF.Ranked');
  });

  it('cuts a long About at a sentence, not mid-claim', async () => {
    const first = `${'a'.repeat(200)}.`;
    profile({ ...base, summary: `<p>${first} ${'b'.repeat(200)}.</p>` });
    const out = await getUserLlmsTxt('ada', 'https://x.test/ada');
    expect(out).toContain(`\n${first}\n`);
    expect(out).not.toContain('bbb');
  });

  it('cuts a project line at a sentence, or a word with an ellipsis', async () => {
    const sentence = `${'a'.repeat(100)}.`;
    profile({
      ...base,
      projects: [
        { title: 'One', description: `<p>${sentence} ${'b'.repeat(100)}</p>` },
        { title: 'Two', description: `<p>${'word '.repeat(60)}</p>` },
      ],
    });
    const out = await getUserLlmsTxt('ada', 'https://x.test/ada');
    expect(out).toContain(`- One: ${sentence}\n`);
    expect(out).toMatch(/- Two: .*word…\n/);
  });

  it('decodes entities in project text', async () => {
    profile({
      ...base,
      projects: [{ title: 'P', description: '<p>R&amp;D tool</p>' }],
    });
    expect(await getUserLlmsTxt('ada', 'https://x.test/ada')).toContain(
      '- P: R&D tool',
    );
  });
});
