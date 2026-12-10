'use client';

import { useRef, useState } from 'react';
import type { GalleryPhotoSchemaType } from '@/lib/resume';
import { Lightbox } from '@/components/composite/Lightbox';
import { getOptimizedImageUrl } from '@/lib/utils';
import { themeClassesAbove } from './AttachmentsPreview';

// A masonry grid that runs past the page column to the window's edges, with
// each photo at its own proportions. Clicking one opens the Lightbox.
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
        className="relative left-1/2 w-screen -translate-x-1/2 columns-2 gap-4 px-4 sm:columns-3 lg:columns-4 2xl:columns-5 print:hidden"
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
            className="mb-4 block w-full break-inside-avoid overflow-hidden rounded-lg bg-[var(--theme-media-bg)] outline-none focus-visible:ring-2 focus-visible:ring-theme-primary"
          >
            {photo.type === 'video' ? (
              <video
                src={photo.url}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                width={photo.width}
                height={photo.height}
                className="block h-auto w-full"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getOptimizedImageUrl(photo.url) || photo.url}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading={index < 8 ? 'eager' : 'lazy'}
                className="block h-auto w-full"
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
