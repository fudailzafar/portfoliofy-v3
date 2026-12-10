import type { ResumeDataSchemaType } from '@/lib/resume';

// Stamps `updatedAt` on every page whose title or content differs from what is
// stored, and keeps the stored stamp on pages that did not change. The client
// never decides this: whatever `updatedAt` it sends is replaced, so the date
// search engines see ("dateModified") reflects real edits only.
export function stampPageUpdates<
  T extends ResumeDataSchemaType | null | undefined,
>(
  incoming: T,
  stored: ResumeDataSchemaType | null | undefined,
  now: Date = new Date(),
): T {
  if (!incoming?.pages?.length) return incoming;

  const storedById = new Map((stored?.pages || []).map((p) => [p.id, p]));
  const stamp = now.toISOString();

  const pages = incoming.pages.map((page) => {
    const { updatedAt: _ignored, ...rest } = page;
    void _ignored;
    const before = storedById.get(page.id);
    if (!before) return { ...rest, updatedAt: stamp };
    const changed =
      (before.title ?? '') !== (page.title ?? '') ||
      (before.content ?? '') !== (page.content ?? '');
    const updatedAt = changed ? stamp : before.updatedAt;
    return updatedAt ? { ...rest, updatedAt } : rest;
  });

  return { ...incoming, pages };
}
