'use client';

import React, { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { parseMediaPath } from '@/lib/mediaLinks';
import { GlobalSidebar } from './GlobalSidebar';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_PEEK,
  SIDEBAR_SLIDE,
  useSidebarStore,
} from '@/store/useSidebarStore';

// The page fades in whenever its key changes. Switching a profile's tabs, or
// opening one of its photos or videos in the lightbox, rewrites the address
// (/ada becomes /ada/writing or /ada/gallery/<id>) without leaving the page,
// so those addresses share a key and the profile isn't remounted or faded.
// A post (/ada/writing/notes) is a different page and keeps its own key.
export const pageKey = (pathname: string): string => {
  const profilePath = parseMediaPath(pathname)?.profilePath ?? pathname;
  return profilePath.replace(/^(\/[^/]+)?\/(writing|gallery)\/?$/, '$1') || '/';
};

export function ClientLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isOpen, setIsOpen, sidebarWidth, setSidebarWidth } =
    useSidebarStore();
  const pathname = usePathname();

  useEffect(() => {
    const updateWidth = () =>
      setSidebarWidth(
        Math.min(SIDEBAR_MAX_WIDTH, window.innerWidth - SIDEBAR_PEEK),
      );
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [setSidebarWidth]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Listen for Cmd+E or Ctrl+E
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (e.shiftKey) {
          setIsOpen(true);
          window.dispatchEvent(new CustomEvent('toggleExploreMode'));
        } else {
          setIsOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setIsOpen]);

  // Auto-close sidebar on mobile when navigating
  useEffect(() => {
    if (window.innerWidth < 768) {
      setIsOpen(false);
    }
  }, [pathname, setIsOpen]);

  // Expose sidebar state via CSS variable so other fixed elements (like edit button) can follow
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty(
      '--sidebar-offset',
      isOpen ? `${sidebarWidth}px` : '0px',
    );
  }, [isOpen, sidebarWidth]);

  return (
    <TooltipProvider delayDuration={0}>
      <div className="relative flex min-h-screen w-full overflow-x-hidden bg-surface-1 font-sans">
        {/* Sliding Sidebar */}
        <motion.div
          className="fixed left-0 top-0 z-40 h-full print:hidden"
          style={{ width: sidebarWidth }}
          initial={{ x: -sidebarWidth }}
          animate={{ x: isOpen ? 0 : -sidebarWidth }}
          transition={SIDEBAR_SLIDE}
        >
          <GlobalSidebar />
        </motion.div>

        {/* Click-away overlay */}
        {isOpen && (
          <div
            className="fixed inset-0 z-30 bg-transparent"
            onClick={() => setIsOpen(false)}
          />
        )}

        {/* Main Content Layer */}
        <motion.div
          animate={{
            x: isOpen ? sidebarWidth : 0,
          }}
          transition={SIDEBAR_SLIDE}
          className="relative z-10 flex min-h-screen min-w-0 flex-1 flex-col bg-surface-1 print:!transform-none print:shadow-none"
        >
          <motion.div
            key={pageKey(pathname)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="flex min-h-screen min-w-0 flex-1 flex-col"
          >
            {children}
          </motion.div>
        </motion.div>

        {/* Floating Menu Toggle Button */}
        <motion.div
          className="fixed bottom-[30px] left-6 z-50 flex items-center gap-3 print:hidden"
          animate={{ x: isOpen ? sidebarWidth : 0 }}
          transition={SIDEBAR_SLIDE}
        >
          <Tooltip>
            <TooltipTrigger asChild className="print:hidden">
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Menu"
                className="flex size-[48px] flex-col items-center justify-center gap-1 rounded-full bg-[#fff] shadow-[0_0_0_1px_rgba(0,0,0,0.1),0_3px_8px_rgba(0,0,0,0.05)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1 dark:bg-[#333] dark:shadow-none"
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="text-content-primary"
                >
                  <rect
                    x="5"
                    y="6.75"
                    width="14"
                    height="1.5"
                    rx="0.5"
                    fill="currentColor"
                  />
                  <rect
                    x="5"
                    y="11.25"
                    width="14"
                    height="1.5"
                    rx="0.5"
                    fill="currentColor"
                  />
                  <rect
                    x="5"
                    y="15.75"
                    width="9"
                    height="1.5"
                    rx="0.5"
                    fill="currentColor"
                  />
                </svg>
              </motion.button>
            </TooltipTrigger>
            <TooltipContent
              side="top"
              sideOffset={12}
              className="flex items-center gap-1.5 rounded-lg border-none bg-action-primary px-3 py-1.5 text-[13px] font-medium text-surface-1 shadow-md"
            >
              <span>Menu</span>
              <span className="text-[11px] tracking-tighter opacity-60">
                ⌘ E
              </span>
            </TooltipContent>
          </Tooltip>
        </motion.div>
      </div>
    </TooltipProvider>
  );
}
