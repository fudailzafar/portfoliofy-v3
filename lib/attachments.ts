import type { AttachmentSchemaType } from '@/lib/resume';

// An item's attachments are one list, in the order its owner chose. Pages sit
// in it as {id, type:'page'} stubs (the page itself lives in resume.pages);
// photos and videos sit in it whole. Everything here keeps that one order.

export type DisplayAttachment = {
  kind: 'page' | 'media';
  // The page itself for a page, the photo or video for media.
  item: AttachmentSchemaType;
};

export function attachmentKey(a: AttachmentSchemaType): string {
  return `${a.type === 'page' ? 'page' : 'media'}:${a.id}`;
}

function isShown(
  a: AttachmentSchemaType,
  pagesById: Map<string, AttachmentSchemaType>,
): boolean {
  return a.type !== 'page' || pagesById.has(a.id);
}

// What to draw, in the owner's order. A stub to a deleted page is skipped.
export function orderedAttachments(
  attachments: AttachmentSchemaType[] | undefined,
  pages: AttachmentSchemaType[] | undefined,
): DisplayAttachment[] {
  const pagesById = new Map((pages || []).map((p) => [p.id, p]));
  const shown: DisplayAttachment[] = [];
  for (const a of attachments || []) {
    if (a.type !== 'page') {
      shown.push({ kind: 'media', item: a });
      continue;
    }
    const page = pagesById.get(a.id);
    if (page) shown.push({ kind: 'page', item: page });
  }
  return shown;
}

// Moves one attachment a step earlier (-1) or later (1) past the nearest one
// that is actually shown, so a hidden stub never makes an arrow do nothing.
export function moveAttachment(
  attachments: AttachmentSchemaType[],
  key: string,
  direction: -1 | 1,
  pages: AttachmentSchemaType[] | undefined,
): AttachmentSchemaType[] {
  const pagesById = new Map((pages || []).map((p) => [p.id, p]));
  const from = attachments.findIndex((a) => attachmentKey(a) === key);
  if (from === -1) return attachments;

  let to = from + direction;
  while (
    to >= 0 &&
    to < attachments.length &&
    !isShown(attachments[to], pagesById)
  ) {
    to += direction;
  }
  if (to < 0 || to >= attachments.length) return attachments;

  const next = [...attachments];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function removeAttachment(
  attachments: AttachmentSchemaType[],
  key: string,
): AttachmentSchemaType[] {
  return attachments.filter((a) => attachmentKey(a) !== key);
}

// The media dialog hands back every photo and video the item should have.
// They take the places the old media held, so pages stay where they were;
// anything new goes on the end, and anything the dialog dropped is gone.
export function withMedia(
  attachments: AttachmentSchemaType[],
  media: AttachmentSchemaType[],
): AttachmentSchemaType[] {
  const queue = [...media];
  const result: AttachmentSchemaType[] = [];
  for (const a of attachments) {
    if (a.type === 'page') {
      result.push(a);
    } else {
      const next = queue.shift();
      if (next) result.push(next);
    }
  }
  return [...result, ...queue];
}

// The page picker hands back the ids that should be attached. Pages already
// attached keep their place, unticked ones go, and new ones go on the end.
export function withPages(
  attachments: AttachmentSchemaType[],
  pageIds: string[],
): AttachmentSchemaType[] {
  const wanted = new Set(pageIds);
  const kept = attachments.filter((a) => a.type !== 'page' || wanted.has(a.id));
  const already = new Set(
    kept.filter((a) => a.type === 'page').map((a) => a.id),
  );
  const added = pageIds
    .filter((id) => !already.has(id))
    .map((id) => ({
      id,
      type: 'page' as const,
      hidden: false,
      isBlurred: false,
    }));
  return [...kept, ...added];
}
