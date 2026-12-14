'use client';

import { useEffect, useRef, useState } from 'react';
import { useMediaLightbox } from '@/lib/MediaLinksContext';
import type { GalleryPhotoSchemaType } from '@/lib/resume';
import { Lightbox } from '@/components/composite/Lightbox';
import { getOptimizedImageUrl } from '@/lib/utils';
import { themeClassesAbove } from './AttachmentsPreview';

// A grid of equal 4:5 tiles inside the page column, each photo centre-cropped
// to fill. Clicking one opens the Lightbox, which shows it whole.
export function PublicGallery({
  photos,
}: {
  photos?: GalleryPhotoSchemaType[];
}) {
  const [themeClassName, setThemeClassName] = useState('theme-default');
  const gridRef = useRef<HTMLDivElement>(null);

  // The caption stands in for alt text the owner hasn't written.
  const visible = (photos || [])
    .filter((p) => !p.hidden && p.url && p.type !== 'page')
    .map((p) => ({ ...p, alt: p.alt || p.caption }));

  const lightbox = useMediaLightbox(visible);

  // The lightbox renders in a portal, so carry the profile's theme along. Done
  // when it opens, since a link can open it with no click.
  useEffect(() => {
    if (lightbox.open) setThemeClassName(themeClassesAbove(gridRef.current));
  }, [lightbox.open]);

  return (
    <>
      <div
        ref={gridRef}
        className="grid w-full grid-cols-2 gap-3 min-[481px]:grid-cols-3 print:hidden"
      >
        {visible.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            aria-label={`Open ${photo.alt || (photo.type === 'video' ? 'video' : 'photo')}`}
            onClick={() => lightbox.openAt(index)}
            className="block aspect-[4/5] w-full overflow-hidden rounded-lg bg-[var(--theme-media-bg)] outline-none focus-visible:ring-2 focus-visible:ring-theme-primary"
          >
            {photo.type === 'video' ? (
              <video
                src={photo.url}
                poster={getOptimizedImageUrl(photo.poster)}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                width={photo.width}
                height={photo.height}
                className="block h-full w-full object-cover"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getOptimizedImageUrl(photo.url) || photo.url}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading={index < 8 ? 'eager' : 'lazy'}
                className="block h-full w-full object-cover"
              />
            )}
          </button>
        ))}
      </div>

      <Lightbox
        attachments={visible}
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
