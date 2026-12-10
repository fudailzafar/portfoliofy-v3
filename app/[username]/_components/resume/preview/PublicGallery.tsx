'use client';

import { useEffect, useRef, useState } from 'react';
import type { GalleryPhotoSchemaType } from '@/lib/resume';
import { Lightbox } from '@/components/composite/Lightbox';
import { getOptimizedImageUrl } from '@/lib/utils';
import { themeClassesAbove } from './AttachmentsPreview';

// Must match the breakpoints in DESIGN.md's Gallery tab entry.
const columnsFor = (width: number) =>
  width >= 1536 ? 5 : width >= 1024 ? 4 : width >= 640 ? 3 : 2;

// The server can't know the window, so it renders 3 columns and the browser
// corrects that on load.
function useColumnCount() {
  const [count, setCount] = useState(3);
  useEffect(() => {
    const update = () => setCount(columnsFor(window.innerWidth));
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return count;
}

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
  const columnCount = useColumnCount();

  // The caption stands in for alt text the owner hasn't written.
  const visible = (photos || [])
    .filter((p) => !p.hidden && p.url && p.type !== 'page')
    .map((p) => ({ ...p, alt: p.alt || p.caption }));

  // Dealt left to right, so the grid reads in the editor's order row by row.
  const columns = Array.from({ length: columnCount }, (_, c) =>
    visible
      .map((photo, index) => ({ photo, index }))
      .filter(({ index }) => index % columnCount === c),
  );

  return (
    <>
      <div
        ref={gridRef}
        className="relative left-1/2 flex w-screen -translate-x-1/2 gap-4 px-4 print:hidden"
      >
        {columns.map((column, c) => (
          <div key={c} className="flex min-w-0 flex-1 flex-col gap-4">
            {column.map(({ photo, index }) => (
              <button
                key={photo.id}
                type="button"
                aria-label={`Open ${photo.alt || (photo.type === 'video' ? 'video' : 'photo')}`}
                onClick={() => {
                  setThemeClassName(themeClassesAbove(gridRef.current));
                  setCurrentIndex(index);
                  setLightboxOpen(true);
                }}
                className="block w-full overflow-hidden rounded-lg bg-[var(--theme-media-bg)] outline-none focus-visible:ring-2 focus-visible:ring-theme-primary"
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
                    loading={index < 10 ? 'eager' : 'lazy'}
                    className="block h-auto w-full"
                  />
                )}
              </button>
            ))}
          </div>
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
