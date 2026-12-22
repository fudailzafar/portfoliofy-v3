'use client';

import { useState } from 'react';
import { AttachmentSchemaType } from '@/lib/resume';
import {
  attachmentKey,
  moveAttachment,
  orderedAttachments,
  removeAttachment,
  withMedia,
  withPages,
} from '@/lib/attachments';
import { Button } from '@/components/ui/button';
import { MediaUploadDialog } from './MediaUploadDialog';
import { AttachPagesDialog } from './AttachPagesDialog';
import { PageAttachmentCard } from './PageAttachmentCard';
import { useResumeStore } from '@/store/useResumeStore';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  XIcon,
} from '@phosphor-icons/react/ssr';
import { cn, getOptimizedImageUrl } from '@/lib/utils';

interface SectionAttachmentsProps {
  attachments: AttachmentSchemaType[];
  onChange: (attachments: AttachmentSchemaType[]) => void;
  // Hides "Add a page" for sections that only hold images and videos.
  mediaOnly?: boolean;
}

export function SectionAttachments({
  attachments,
  onChange,
  mediaOnly = false,
}: SectionAttachmentsProps) {
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isAttachPagesOpen, setIsAttachPagesOpen] = useState(false);
  const resumePages = useResumeStore((state) => state.resume?.pages) || [];

  const pageStubs = attachments.filter((a) => a.type === 'page');
  const mediaAttachments = attachments.filter((a) => a.type !== 'page');
  // One strip, in the order the owner chose, pages and media together.
  const shown = orderedAttachments(attachments, resumePages);

  const handleSaveUploads = (newMedia: AttachmentSchemaType[]) => {
    onChange(withMedia(attachments, newMedia));
  };

  const handleAttachPagesSave = (pageIds: string[]) => {
    onChange(withPages(attachments, pageIds));
  };

  const handleMove = (key: string, direction: -1 | 1) => {
    onChange(moveAttachment(attachments, key, direction, resumePages));
  };

  const handleRemove = (key: string) => {
    onChange(removeAttachment(attachments, key));
  };

  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-content-secondary">
          {mediaOnly ? 'Media' : 'Attachments'}
        </span>
        <div className="flex items-center gap-2">
          {!mediaOnly && (
            <button
              className="flex h-5 items-center justify-center rounded-full p-4 text-xs font-medium dark:border-none dark:bg-border-subtle"
              onClick={() => setIsAttachPagesOpen(true)}
            >
              Add a page
            </button>
          )}
          <button
            className="flex h-5 items-center justify-center rounded-full p-4 text-xs font-medium dark:border-none dark:bg-border-subtle"
            onClick={() => setIsUploadOpen(true)}
          >
            Add media
          </button>
        </div>
      </div>

      {shown.length > 0 && (
        <div className="theme-default custom-scrollbar mb-2 flex max-w-full snap-x items-start gap-3 overflow-x-auto pb-2">
          {shown.map(({ kind, item }, index) => {
            const key = attachmentKey(item);
            return (
              <div
                key={key}
                className={cn(
                  'group relative shrink-0 snap-center',
                  kind === 'page'
                    ? 'w-[300px]'
                    : 'h-[90px] overflow-hidden rounded-lg border border-border-strong bg-surface-2',
                )}
              >
                {kind === 'page' ? (
                  <PageAttachmentCard attachment={item} />
                ) : item.type === 'video' ? (
                  <video
                    src={item.url}
                    poster={getOptimizedImageUrl(item.poster)}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="h-full w-auto min-w-[90px] object-cover"
                    preload="metadata"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.url}
                    alt={item.filename || 'Attachment'}
                    loading="lazy"
                    className="h-full w-auto min-w-[90px] object-cover"
                  />
                )}
                <div className="absolute right-1.5 top-1.5 z-10 flex items-center gap-[2px]">
                  {shown.length > 1 && (
                    <div className="flex items-stretch divide-x divide-white/20 overflow-hidden rounded-full border border-white/20 bg-black/60 text-white shadow-sm backdrop-blur-md">
                      {index > 0 && (
                        <button
                          aria-label="Move earlier"
                          onClick={(e) => {
                            e.preventDefault();
                            handleMove(key, -1);
                          }}
                          className="flex items-center justify-center px-1 py-1 transition-colors hover:bg-white/20"
                        >
                          <ArrowLeftIcon className="h-3 w-3" />
                        </button>
                      )}
                      {index < shown.length - 1 && (
                        <button
                          aria-label="Move later"
                          onClick={(e) => {
                            e.preventDefault();
                            handleMove(key, 1);
                          }}
                          className="flex items-center justify-center px-1 py-1 transition-colors hover:bg-white/20"
                        >
                          <ArrowRightIcon className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    aria-label="Remove"
                    onClick={(e) => {
                      e.preventDefault();
                      handleRemove(key);
                    }}
                    className="rounded-full border border-white/20 bg-black/60 p-1 text-white shadow-sm backdrop-blur-md transition-colors hover:bg-white/20"
                  >
                    <XIcon className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {attachments.length === 0 && (
        <div className="bg-surface-2/30 flex items-center justify-center rounded-lg border border-dashed border-border-strong p-6">
          <p className="text-sm text-content-muted">
            {mediaOnly ? 'No media yet' : 'No attachments yet'}
          </p>
        </div>
      )}

      <MediaUploadDialog
        open={isUploadOpen}
        onOpenChange={setIsUploadOpen}
        existingAttachments={mediaAttachments}
        onSave={handleSaveUploads}
      />

      <AttachPagesDialog
        open={isAttachPagesOpen}
        onOpenChange={setIsAttachPagesOpen}
        pages={resumePages}
        attachedPageIds={pageStubs.map((s) => s.id)}
        onSave={handleAttachPagesSave}
      />
    </div>
  );
}
