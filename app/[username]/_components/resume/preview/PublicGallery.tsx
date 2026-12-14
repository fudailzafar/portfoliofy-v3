'use client';

import { useRef, useState } from 'react';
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
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [themeClassName, setThemeClassName] = useState('theme-default');
  const gridRef = useRef<HTMLDivElement>(null);

  // The caption stands in for alt text the owner hasn't written.
  const visible = (photos || [])
    .filter((p) => !p.hidden && p.url && p.type !== 'page')
    .map((p) => ({ ...p, alt: p.alt || p.caption }));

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
            onClick={() => {
              setThemeClassName(themeClassesAbove(gridRef.current));
              setCurrentIndex(index);
              setLightboxOpen(true);
            }}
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
        currentIndex={currentIndex}
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        onIndexChange={setCurrentIndex}
        themeClassName={themeClassName}
      />
    </>
  );
}
