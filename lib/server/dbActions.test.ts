import { describe, it, expect, beforeEach, vi } from 'vitest';

// sql is called as a tagged template: sql`UPDATE ... ${x}`, which is just a
// function call under the hood — a plain vi.fn() works as the mock.
const { sqlMock } = vi.hoisted(() => ({ sqlMock: vi.fn() }));
vi.mock('@/lib/server/db', () => ({ default: sqlMock }));
vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }));

import {
  setCustomDomain,
  createUsernameLookup,
  checkUsernameAvailability,
  updateUsername,
  storeResume,
  ResumeConflictError,
  undoLastResumeChange,
  restoreResumeSnapshot,
} from './dbActions';

describe('setCustomDomain', () => {
  beforeEach(() => {
    sqlMock.mockReset();
  });

  it('returns success on a clean write', async () => {
    sqlMock.mockResolvedValueOnce(undefined);

    const result = await setCustomDomain('user-1', 'example.com');

    expect(result).toEqual({ success: true });
  });

  it('classifies a unique-constraint violation as "taken", not a generic error', async () => {
    // The exact shape Postgres throws when users.custom_domain's UNIQUE
    // constraint (users_custom_domain_key) rejects a write — verified
    // directly against the live DB in a rolled-back transaction.
    const conflict = Object.assign(
      new Error(
        'duplicate key value violates unique constraint "users_custom_domain_key"',
      ),
      { code: '23505' },
    );
    sqlMock.mockRejectedValueOnce(conflict);

    const result = await setCustomDomain('user-2', 'already-owned.com');

    expect(result).toEqual({ success: false, reason: 'taken' });
  });

  it('classifies any other DB failure as a generic error, not "taken"', async () => {
    const dbDown = Object.assign(new Error('connection refused'), {
      code: 'ECONNREFUSED',
    });
    sqlMock.mockRejectedValueOnce(dbDown);

    const result = await setCustomDomain('user-3', 'example.com');

    expect(result).toEqual({ success: false, reason: 'error' });
  });
});

describe('username validation', () => {
  beforeEach(() => {
    sqlMock.mockReset();
  });

  describe('createUsernameLookup', () => {
    it('rejects an invalid format without touching the DB', async () => {
      const result = await createUsernameLookup({
        userId: 'user-1',
        username: 'a', // too short
      });

      expect(result).toBe(false);
      expect(sqlMock).not.toHaveBeenCalled();
    });

    it('rejects a reserved word (case-insensitively) without touching the DB', async () => {
      const result = await createUsernameLookup({
        userId: 'user-1',
        username: 'FAQ',
      });

      expect(result).toBe(false);
      expect(sqlMock).not.toHaveBeenCalled();
    });

    it('normalizes to lowercase before insert, so "Bob" and "bob" cannot both be claimed', async () => {
      sqlMock.mockResolvedValueOnce(undefined);

      await createUsernameLookup({ userId: 'user-1', username: 'Bob' });

      // The tagged-template call receives (strings, userId, username, ...) —
      // find whichever positional arg holds the value actually written.
      const insertedValues = sqlMock.mock.calls[0].slice(1);
      expect(insertedValues).toContain('bob');
      expect(insertedValues).not.toContain('Bob');
    });
  });

  describe('checkUsernameAvailability', () => {
    it('reports an invalid format as unavailable without querying the DB', async () => {
      const result = await checkUsernameAvailability('has spaces');

      expect(result).toEqual({ available: false });
      expect(sqlMock).not.toHaveBeenCalled();
    });

    it('reports a reserved word as unavailable', async () => {
      const result = await checkUsernameAvailability('explore');

      expect(result).toEqual({ available: false });
      expect(sqlMock).not.toHaveBeenCalled();
    });

    it('checks availability case-insensitively', async () => {
      sqlMock.mockResolvedValueOnce([{ id: 'existing-user' }]);

      const result = await checkUsernameAvailability('BOB');

      expect(result).toEqual({ available: false });
      const queriedValues = sqlMock.mock.calls[0].slice(1);
      expect(queriedValues).toContain('bob');
    });
  });

  describe('updateUsername', () => {
    it('rejects an invalid format with reason "invalid"', async () => {
      const result = await updateUsername('user-1', 'no way');

      expect(result).toEqual({ success: false, reason: 'invalid' });
      expect(sqlMock).not.toHaveBeenCalled();
    });

    it('rejects a reserved word with reason "reserved", not a misleading "taken"', async () => {
      const result = await updateUsername('user-1', 'www');

      expect(result).toEqual({ success: false, reason: 'reserved' });
      expect(sqlMock).not.toHaveBeenCalled();
    });

    it('classifies a unique-constraint violation as "taken"', async () => {
      const conflict = Object.assign(
        new Error(
          'duplicate key value violates unique constraint "users_username_key"',
        ),
        { code: '23505' },
      );
      sqlMock.mockRejectedValueOnce(conflict);

      const result = await updateUsername('user-1', 'takenname');

      expect(result).toEqual({ success: false, reason: 'taken' });
    });

    it('succeeds and normalizes to lowercase on a clean update', async () => {
      sqlMock.mockResolvedValueOnce({ count: 1 });

      const result = await updateUsername('user-1', 'NewName');

      expect(result).toEqual({ success: true });
      const updatedValues = sqlMock.mock.calls[0].slice(1);
      expect(updatedValues).toContain('newname');
      expect(updatedValues).not.toContain('NewName');
    });
  });
});

describe('storeResume', () => {
  const save = { status: 'live' as const, version: 3, resumeData: null };

  beforeEach(() => {
    sqlMock.mockReset();
  });

  it('returns the new version', async () => {
    sqlMock.mockResolvedValueOnce([{ version: 4 }]);

    await expect(
      storeResume('user-1', save, { keepStoredPagePasswords: false }),
    ).resolves.toBe(4);
  });

  it('refuses to overwrite a newer version', async () => {
    sqlMock.mockResolvedValueOnce([]);

    await expect(
      storeResume('user-1', save, { keepStoredPagePasswords: false }),
    ).rejects.toBeInstanceOf(ResumeConflictError);
  });

  it('snapshots the profile before an AI edit replaces it', async () => {
    sqlMock
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ version: 4 }]);

    await storeResume('user-1', save, {
      keepStoredPagePasswords: false,
      snapshotSource: 'mcp',
    });

    const statements = sqlMock.mock.calls.map(([parts]) => parts.join('?'));
    expect(statements[0]).toContain('INSERT INTO resume_history');
    expect(statements[1]).toContain('DELETE FROM resume_history');
    expect(statements[2]).toContain('INSERT INTO resumes');
  });
});

describe('undoLastResumeChange', () => {
  const snapshot = { id: 7, version: 4, status: 'live', resumeData: null };

  beforeEach(() => {
    sqlMock.mockReset();
  });

  it('says so when there is nothing to undo', async () => {
    sqlMock.mockResolvedValueOnce([]);
    await expect(undoLastResumeChange('user-1')).resolves.toEqual({
      error: 'There is no AI change to undo.',
    });
  });

  it('refuses when the profile changed after the AI edit', async () => {
    sqlMock
      .mockResolvedValueOnce([snapshot])
      .mockResolvedValueOnce([
        { status: 'live', resumeData: null, version: 6 },
      ]);

    const result = await undoLastResumeChange('user-1');

    expect(result).toHaveProperty('error');
    // Read twice, wrote nothing.
    expect(sqlMock).toHaveBeenCalledTimes(2);
  });

  it('restores the snapshot and forgets it', async () => {
    sqlMock
      .mockResolvedValueOnce([snapshot])
      .mockResolvedValueOnce([{ status: 'live', resumeData: null, version: 5 }])
      // storeResume re-reads the stored profile for page passwords.
      .mockResolvedValueOnce([{ status: 'live', resumeData: null, version: 5 }])
      .mockResolvedValueOnce([{ version: 6 }])
      .mockResolvedValueOnce([]);

    await expect(undoLastResumeChange('user-1')).resolves.toEqual({
      version: 6,
    });

    const lastCall = sqlMock.mock.calls.at(-1)!;
    expect(lastCall[0].join('?')).toContain('DELETE FROM resume_history');
  });
});

describe('restoreResumeSnapshot', () => {
  beforeEach(() => {
    sqlMock.mockReset();
  });

  it('rejects an id that is not a saved version', async () => {
    await expect(
      restoreResumeSnapshot('user-1', 'not-a-number'),
    ).resolves.toEqual({ error: 'No saved version has that id.' });
    expect(sqlMock).not.toHaveBeenCalled();
  });

  it("only looks in the user's own history", async () => {
    sqlMock.mockResolvedValueOnce([]);
    await restoreResumeSnapshot('user-1', '7');
    expect(sqlMock.mock.calls[0][0].join('?')).toContain('user_id =');
  });
});

describe('storeResume page edit dates', () => {
  // The smallest profile the schema accepts, with one post.
  const profile = (content: string) => ({
    header: {
      name: 'Ada',
      shortAbout: '',
      location: '',
      contacts: [],
      skills: [],
    },
    summary: '',
    workExperience: [],
    education: [],
    pages: [{ id: 'p1', type: 'page', title: 'Notes', slug: 'notes', content }],
  });

  beforeEach(() => {
    sqlMock.mockReset();
  });

  function writtenJson() {
    const insert = sqlMock.mock.calls.find(([parts]) =>
      parts.join('?').includes('INSERT INTO resumes'),
    );
    // The values after the template: user id, status, then the profile JSON.
    const json = insert!
      .slice(1)
      .find((v) => typeof v === 'string' && v.startsWith('{'));
    return JSON.parse(json as string);
  }

  it('stamps a post that was edited', async () => {
    sqlMock
      .mockResolvedValueOnce([
        { status: 'live', resumeData: profile('<p>old</p>'), version: 3 },
      ])
      .mockResolvedValueOnce([{ version: 4 }]);

    await storeResume('user-1', {
      status: 'live',
      version: 3,
      resumeData: profile('<p>new</p>') as never,
    });

    expect(writtenJson().pages[0].updatedAt).toEqual(expect.any(String));
  });

  it('does not stamp a post that was not edited', async () => {
    sqlMock
      .mockResolvedValueOnce([
        { status: 'live', resumeData: profile('<p>same</p>'), version: 3 },
      ])
      .mockResolvedValueOnce([{ version: 4 }]);

    await storeResume('user-1', {
      status: 'live',
      version: 3,
      resumeData: profile('<p>same</p>') as never,
    });

    expect(writtenJson().pages[0]).not.toHaveProperty('updatedAt');
  });
});
