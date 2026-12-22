import { describe, expect, it } from 'vitest';
import type { AttachmentSchemaType } from '@/lib/resume';
import {
  attachmentKey,
  moveAttachment,
  orderedAttachments,
  removeAttachment,
  withMedia,
  withPages,
} from './attachments';

const media = (id: string, type: 'image' | 'video' = 'image') =>
  ({ id, type, url: `https://cdn/${id}` }) as AttachmentSchemaType;
const stub = (id: string) =>
  ({
    id,
    type: 'page',
    hidden: false,
    isBlurred: false,
  }) as AttachmentSchemaType;
const page = (id: string) =>
  ({ id, type: 'page', title: `Post ${id}` }) as AttachmentSchemaType;

const ids = (list: AttachmentSchemaType[]) => list.map((a) => a.id);

describe('orderedAttachments', () => {
  it('keeps pages and media in the order they were saved', () => {
    const shown = orderedAttachments(
      [media('v1', 'video'), stub('p1'), media('i1')],
      [page('p1')],
    );

    expect(shown.map((s) => [s.kind, s.item.id])).toEqual([
      ['media', 'v1'],
      ['page', 'p1'],
      ['media', 'i1'],
    ]);
  });

  it('shows the page itself, not its stub', () => {
    const [only] = orderedAttachments([stub('p1')], [page('p1')]);

    expect(only.item.title).toBe('Post p1');
  });

  it('skips a stub whose page was deleted', () => {
    const shown = orderedAttachments([stub('gone'), media('i1')], [page('p1')]);

    expect(shown.map((s) => s.item.id)).toEqual(['i1']);
  });

  it('copes with no attachments or no pages', () => {
    expect(orderedAttachments(undefined, undefined)).toEqual([]);
    expect(orderedAttachments([media('i1')], undefined)).toHaveLength(1);
  });
});

describe('moveAttachment', () => {
  const list = [media('v1', 'video'), stub('p1'), media('i1')];
  const pages = [page('p1')];

  it('moves a video past a page', () => {
    const next = moveAttachment(list, attachmentKey(list[0]), 1, pages);

    expect(ids(next)).toEqual(['p1', 'v1', 'i1']);
  });

  it('moves a page before a video', () => {
    const next = moveAttachment(list, attachmentKey(list[1]), -1, pages);

    expect(ids(next)).toEqual(['p1', 'v1', 'i1']);
  });

  it('does not change the list it was given', () => {
    moveAttachment(list, attachmentKey(list[0]), 1, pages);

    expect(ids(list)).toEqual(['v1', 'p1', 'i1']);
  });

  it('leaves the first item in place when moved earlier', () => {
    expect(moveAttachment(list, attachmentKey(list[0]), -1, pages)).toBe(list);
  });

  it('leaves the last item in place when moved later', () => {
    expect(moveAttachment(list, attachmentKey(list[2]), 1, pages)).toBe(list);
  });

  it('steps over a stub whose page was deleted', () => {
    const withDeleted = [media('a'), stub('gone'), media('b')];
    const next = moveAttachment(
      withDeleted,
      attachmentKey(withDeleted[2]),
      -1,
      [],
    );

    expect(ids(next)).toEqual(['b', 'gone', 'a']);
  });

  it('tells a page from media that share an id', () => {
    const clash = [media('x'), stub('x')];
    const next = moveAttachment(clash, attachmentKey(clash[1]), -1, [
      page('x'),
    ]);

    expect(next.map((a) => a.type)).toEqual(['page', 'image']);
  });

  it('ignores a key that is not in the list', () => {
    expect(moveAttachment(list, 'media:nope', 1, pages)).toBe(list);
  });
});

describe('removeAttachment', () => {
  it('removes only the one asked for', () => {
    const list = [media('x'), stub('x'), media('y')];

    expect(
      removeAttachment(list, attachmentKey(list[1])).map(attachmentKey),
    ).toEqual(['media:x', 'media:y']);
  });
});

describe('withMedia', () => {
  it('keeps pages where they were when media is added', () => {
    const next = withMedia(
      [media('v1', 'video'), stub('p1')],
      [media('v1', 'video'), media('i1')],
    );

    expect(ids(next)).toEqual(['v1', 'p1', 'i1']);
  });

  it('keeps a page in the middle when media around it is removed', () => {
    const next = withMedia([media('a'), stub('p1'), media('b')], [media('b')]);

    expect(ids(next)).toEqual(['b', 'p1']);
  });

  it('follows the dialog when it reorders media', () => {
    const next = withMedia(
      [media('a'), stub('p1'), media('b')],
      [media('b'), media('a')],
    );

    expect(ids(next)).toEqual(['b', 'p1', 'a']);
  });

  it('adds media to an item that only has pages', () => {
    expect(ids(withMedia([stub('p1')], [media('i1')]))).toEqual(['p1', 'i1']);
  });

  it('clears media but keeps pages', () => {
    expect(ids(withMedia([media('a'), stub('p1')], []))).toEqual(['p1']);
  });
});

describe('withPages', () => {
  it('keeps pages already attached in place and adds new ones last', () => {
    const next = withPages(
      [stub('p1'), media('v1', 'video'), stub('p2')],
      ['p2', 'p1', 'p3'],
    );

    expect(ids(next)).toEqual(['p1', 'v1', 'p2', 'p3']);
  });

  it('drops a page that was unticked and keeps media', () => {
    const next = withPages([media('v1', 'video'), stub('p1')], []);

    expect(ids(next)).toEqual(['v1']);
  });

  it('does not duplicate a page ticked again', () => {
    const next = withPages([stub('p1')], ['p1']);

    expect(ids(next)).toEqual(['p1']);
  });
});
