'use client';

import { postPath } from '@/lib/seo';
import { useEffect, useRef, useState } from 'react';
import { useMediaLightbox } from '@/lib/MediaLinksContext';
import { useParams, useRouter } from 'next/navigation';
import { AttachmentSchemaType } from '@/lib/resume';
import { orderedAttachments } from '@/lib/attachments';
import { Lightbox } from '@/components/composite/Lightbox';
import { getOptimizedImageUrl } from '@/lib/utils';
import { PageAttachmentCard } from '@/components/composite/PageAttachmentCard';
import { usePersonalDomainView } from '@/lib/ProfileUrlContext';
import { useResumePages } from '@/lib/ResumePagesContext';

const THEME_CLASS =
  /^theme-(default|brutalist|swiss|klein|red|green|blue|albers)$/;
const CARRIED_CLASS = /^(theme-\w+|typography-\w+|font-(sans|serif|mono))$/;

// The theme, typography and font classes of the nearest themed ancestor.
export function themeClassesAbove(el: HTMLElement | null): string {
  let node: HTMLElement | null = el;
  while (node && !Array.from(node.classList).some((c) => THEME_CLASS.test(c))) {
    node = node.parentElement;
  }
  if (!node) return 'theme-default';
  return Array.from(node.classList)
    .filter((c) => CARRIED_CLASS.test(c))
    .join(' ');
}

export function AttachmentsPreview({
  attachments,
  large = false,
}: {
  attachments?: AttachmentSchemaType[];
  // Showcase strips: the 320px-tall strip posts use, not 90px thumbnails.
  large?: boolean;
}) {
  const [themeClassName, setThemeClassName] = useState('theme-default');
  const stripRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const params = useParams();
  const isPersonalDomainView = usePersonalDomainView();
  const resumePages = useResumePages();

  // The lightbox only knows about image/video — a page attachment gets its
  // own thumbnail card below and navigates to its own URL on click instead.
  const mediaAttachments = (attachments || []).filter((a) => a.type !== 'page');
  const lightbox = useMediaLightbox(mediaAttachments);

  // The lightbox renders in a portal, so carry the profile's theme along. Done
  // when it opens, since a link can open it with no click.
  useEffect(() => {
    if (lightbox.open) setThemeClassName(themeClassesAbove(stripRef.current));
  }, [lightbox.open]);

  if (!attachments || attachments.length === 0) {
    return null;
  }

  // One strip, in the order the owner chose; page stubs resolve to their page.
  const shown = orderedAttachments(attachments, resumePages);

  const handleOpenLightbox = (attachment: AttachmentSchemaType) => {
    const mediaIndex = mediaAttachments.findIndex(
      (a) => a.id === attachment.id,
    );
    if (mediaIndex === -1) return;
    lightbox.openAt(mediaIndex);
  };

  const handleOpenPage = (page: AttachmentSchemaType) => {
    if (!page.slug) return;
    const username = params?.username as string | undefined;
    const href = `${isPersonalDomainView ? '' : `/${username}`}${postPath(page.slug)}`;
    router.push(href);
  };

  return (
    <>
      <div
        ref={stripRef}
        className="custom-scrollbar mb-2 mt-4 flex w-full snap-x gap-3 overflow-x-auto pb-2"
      >
        {shown.map(({ kind, item }) =>
          kind === 'page' ? (
            <button
              key={`page:${item.id}`}
              type="button"
              onClick={() => handleOpenPage(item)}
              className="w-full max-w-[415px] shrink-0 snap-center text-left"
            >
              <PageAttachmentCard attachment={item} />
            </button>
          ) : (
            <button
              key={`media:${item.id}`}
              type="button"
              aria-label={`Open ${item.type === 'video' ? 'video' : 'image'}`}
              className={`group relative shrink-0 cursor-pointer snap-center overflow-hidden rounded-lg border ${large ? 'h-[320px]' : 'h-[90px]'}`}
              onClick={() => handleOpenLightbox(item)}
            >
              {item.type === 'video' ? (
                <video
                  src={item.url}
                  poster={getOptimizedImageUrl(item.poster)}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-full w-auto object-cover"
                  preload="metadata"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.url}
                  alt={item.alt || ''}
                  loading="lazy"
                  className="h-full w-auto object-cover"
                />
              )}
            </button>
          ),
        )}
      </div>

      <Lightbox
        attachments={mediaAttachments}
        currentIndex={lightbox.index}
        open={lightbox.open}
        onOpenChange={(open) => !open && lightbox.close()}
        onIndexChange={lightbox.setIndex}
        linkFor={lightbox.linkFor}
        themeClassName={themeClassName}
      />
    </>
  );
}
