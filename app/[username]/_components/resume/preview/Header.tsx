'use client';

import { StatusText } from '@/components/composite/StatusText';
import { useState } from 'react';
import { AvatarPlaceholderIcon } from '@/components/composite/AvatarPlaceholderIcon';
import { ResumeDataSchemaType } from '@/lib/resume';
import { UserProfile } from '@/lib/server/cachedFunctions';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import dynamic from 'next/dynamic';

const StatusEditor = dynamic(
  () => import('./StatusEditor').then((mod) => mod.StatusEditor),
  { ssr: false },
);
import { AnimatePresence } from 'framer-motion';
import { SmileyIcon } from '@phosphor-icons/react/ssr';
import { ensureHttps } from '@/lib/utils';

function getRelativeTime(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'A few seconds ago';

  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return rtf.format(-diffInMinutes, 'minute');

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return rtf.format(-diffInHours, 'hour');

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) return rtf.format(-diffInDays, 'day');

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) return rtf.format(-diffInMonths, 'month');

  const diffInYears = Math.floor(diffInMonths / 12);
  return rtf.format(-diffInYears, 'year');
}

// A plain <img>, so the picture is in the server's HTML for search engines.
// Radix's AvatarImage only adds it once it has loaded in the browser.
function ProfilePicture({ src, name }: { src?: string; name: string }) {
  const [failedSrc, setFailedSrc] = useState<string>();

  return (
    <span
      className="flex size-[92px] shrink-0 overflow-hidden rounded-full"
      aria-hidden="true"
    >
      {src && src !== failedSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          // An image can fail before React is listening for the error.
          ref={(img) => {
            if (img?.complete && img.naturalWidth === 0) setFailedSrc(src);
          }}
          src={src}
          alt={`${name}'s profile picture`}
          onError={() => setFailedSrc(src)}
          className="aspect-square h-full w-full object-cover"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center bg-theme-bg">
          <AvatarPlaceholderIcon className="text-theme-border" />
        </span>
      )}
    </span>
  );
}

export function Header({
  header,
  picture,
  isOwner,
  userProfile,
  hideSocialFeatures = false,
}: {
  header: ResumeDataSchemaType['header'];
  picture?: string;
  isOwner?: boolean;
  userProfile?: UserProfile;
  hideSocialFeatures?: boolean;
}) {
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [currentStatus, setCurrentStatus] = useState({
    emoji: userProfile?.statusEmoji || null,
    text: userProfile?.statusText || null,
    updatedAt: userProfile?.statusUpdatedAt || null,
  });

  return (
    <div className="mb-8">
      <header className="flex items-center gap-4">
        {!hideSocialFeatures && (
          <div className="relative">
            <ProfilePicture src={picture} name={header.name} />

            {isOwner && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      id="status-toggle-btn"
                      onClick={() => setIsEditingStatus((prev) => !prev)}
                      aria-label="Set status"
                      className="absolute bottom-0 right-0 flex h-6 w-8 items-center justify-center rounded-full bg-theme-bg text-base text-theme-primary shadow-[0_0_0_1px_#0000000d,0_1px_4px_#0000001a] transition-transform active:scale-95 dark:bg-theme-border dark:shadow-none"
                    >
                      <span className="flex items-center justify-center font-emoji leading-none">
                        {currentStatus.emoji || <SmileyIcon size={16} />}
                      </span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Set status</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {!isOwner && currentStatus.emoji && (
              <div className="absolute bottom-0 right-0 flex h-6 w-8 items-center justify-center rounded-full bg-theme-bg text-base text-theme-primary shadow-[0_0_0_1px_#0000000d,0_1px_4px_#0000001a] dark:bg-theme-border dark:shadow-none">
                <span className="flex items-center justify-center font-emoji leading-none">
                  {currentStatus.emoji}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex-1">
          <h1
            className="font-regular text-xl leading-[26px] text-theme-primary"
            id="resume-name"
          >
            {header.name}
          </h1>

          {/* Subtitle: {Role} in {Location}, {Pronouns} */}
          {(header.shortAbout || header.location || header.pronouns) && (
            <p
              className="text-pretty text-[length:var(--type-size)] leading-[var(--line-height)] text-theme-secondary"
              aria-labelledby="resume-name"
            >
              {(() => {
                const mainText = [
                  header.shortAbout,
                  header.location
                    ? header.shortAbout
                      ? `in ${header.location}`
                      : header.location
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                const pronounsText = header.pronouns
                  ? mainText
                    ? `, ${header.pronouns}`
                    : header.pronouns
                  : '';
                return `${mainText}${pronounsText}`;
              })()}
            </p>
          )}

          {/* Website Link */}
          {header.website && (
            <a
              href={ensureHttps(header.website)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 flex h-6 w-fit items-center rounded-full bg-[#F6F6F6] px-[10px] text-[length:var(--secondary-type-size)] leading-[var(--line-height)] text-theme-secondary transition-colors active:bg-[#F2F2F2] dark:bg-[#383838] dark:active:bg-[#4E4E4E]"
            >
              {header.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
            </a>
          )}
        </div>
      </header>

      {/* Status Editor Dialog */}
      <AnimatePresence>
        {isEditingStatus && !hideSocialFeatures && (
          <StatusEditor
            initialEmoji={currentStatus.emoji}
            initialText={currentStatus.text}
            onClose={() => setIsEditingStatus(false)}
            onSave={(emoji, text, date) =>
              setCurrentStatus({ emoji, text, updatedAt: date })
            }
          />
        )}
      </AnimatePresence>

      {/* Status Display Bubble */}
      {!isEditingStatus && !hideSocialFeatures && currentStatus.text && (
        <div className="relative -mx-2 mt-4 flex w-[calc(100%+16px)] flex-col gap-1 rounded-3xl bg-theme-bg px-6 py-[18px] shadow-[0_0_0_1px_#0000000d,0_1px_4px_#0000001a] dark:bg-theme-border dark:shadow-none min-[481px]:mx-0 min-[481px]:w-full">
          {/* Speech Bubble Tail — centered under the status toggle button */}
          <svg
            width="26"
            height="12"
            viewBox="0 0 26 12"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute -top-[11px] left-[72px] min-[481px]:left-[64px]"
            aria-hidden="true"
          >
            <mask
              id="header-tail-mask"
              style={{ maskType: 'alpha' }}
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width="26"
              height="10"
            >
              <rect width="26" height="10" fill="#C4C4C4" />
            </mask>
            <g mask="url(#header-tail-mask)" className="dark:hidden">
              <g filter="url(#header-tail-filter)">
                <path
                  d="M11.5858 3.41422C12.3668 2.63317 13.6332 2.63317 14.4142 3.41422L19.6569 8.65685C21.1571 10.1571 23.192 11 25.3137 11H26V12H0V11H0.686293C2.80802 11 4.84286 10.1571 6.34315 8.65685L11.5858 3.41422Z"
                  fill="#C4C4C4"
                />
                <path
                  d="M26.5 11V10.5H26H25.3137C23.3246 10.5 21.4169 9.70982 20.0104 8.3033L14.7678 3.06066C13.7915 2.08435 12.2085 2.08435 11.2322 3.06066L5.98959 8.3033C4.58307 9.70982 2.67542 10.5 0.686293 10.5H0H-0.5V11V12V12.5H0H26H26.5V12V11Z"
                  stroke="black"
                  strokeOpacity="0.05"
                />
              </g>
            </g>
            <path
              d="M11.5858 3.41422C12.3668 2.63317 13.6332 2.63317 14.4142 3.41422L19.6569 8.65685C21.1571 10.1571 23.192 11 25.3137 11H26V12H0V11H0.686293C2.80802 11 4.84286 10.1571 6.34315 8.65685L11.5858 3.41422Z"
              className="fill-theme-bg dark:fill-theme-border"
            />
            <defs>
              <filter
                id="header-tail-filter"
                x="-5"
                y="-1.17157"
                width="36"
                height="19.1716"
                filterUnits="userSpaceOnUse"
                colorInterpolationFilters="sRGB"
              >
                <feFlood floodOpacity="0" result="BackgroundImageFix" />
                <feColorMatrix
                  in="SourceAlpha"
                  type="matrix"
                  values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
                />
                <feOffset dy="1" />
                <feGaussianBlur stdDeviation="2" />
                <feColorMatrix
                  type="matrix"
                  values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.05 0"
                />
                <feBlend
                  mode="normal"
                  in2="BackgroundImageFix"
                  result="effect1_dropShadow"
                />
                <feBlend
                  mode="normal"
                  in="SourceGraphic"
                  in2="effect1_dropShadow"
                  result="shape"
                />
              </filter>
            </defs>
          </svg>
          <StatusText
            text={currentStatus.text}
            className="text-[length:var(--type-size)] leading-[var(--line-height)] text-theme-secondary"
          />
          <span className="text-[length:var(--secondary-type-size)] leading-[var(--line-height)] text-theme-muted">
            {getRelativeTime(currentStatus.updatedAt)}
          </span>
        </div>
      )}
    </div>
  );
}
