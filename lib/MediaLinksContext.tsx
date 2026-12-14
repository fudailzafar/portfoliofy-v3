'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname } from 'next/navigation';
import {
  mediaLinkIndex,
  parseMediaPath,
  type MediaLink,
} from '@/lib/mediaLinks';
import { tabPath } from '@/lib/seo';
import type { ResumeDataSchemaType } from '@/lib/resume';

type MediaLinks = {
  index: Map<string, MediaLink>;
  // Where the profile lives on the host being served: '' at the root of a
  // subdomain or custom domain, '/username' on the main site.
  profileBase: string;
  // The profile's main address, which copied links use whichever host the
  // visitor is on: the custom domain, or portfoliofy.site/username.
  profileUrl: string;
};

const MediaLinksContext = createContext<MediaLinks | null>(null);

export function MediaLinksProvider({
  resume,
  profileBase,
  profileUrl,
  children,
}: {
  resume: ResumeDataSchemaType;
  profileBase: string;
  profileUrl?: string;
  children: React.ReactNode;
}) {
  const value = useMemo(
    () =>
      profileUrl === undefined
        ? null
        : { index: mediaLinkIndex(resume), profileBase, profileUrl },
    [resume, profileBase, profileUrl],
  );
  return (
    <MediaLinksContext.Provider value={value}>
      {children}
    </MediaLinksContext.Provider>
  );
}

export function useMediaLinks(): MediaLinks | null {
  return useContext(MediaLinksContext);
}

/**
 * Open state for a Lightbox over `items`. Where the profile can link to every
 * item, the address is the state: opening pushes the item's link, swiping
 * replaces it, closing goes back, and Back and Forward open and close the
 * Lightbox. Anywhere else (the editor) it is plain local state.
 */
export function useMediaLightbox(items: { id: string }[]) {
  const links = useMediaLinks();
  const pathname = usePathname();
  const [localOpen, setLocalOpen] = useState(false);
  const [localIndex, setLocalIndex] = useState(0);
  // Whether the current address was pushed by opening, so closing can go back.
  const pushed = useRef(false);

  const linked =
    !!links && items.length > 0 && items.every((i) => links.index.has(i.id));

  const urlId = linked ? parseMediaPath(pathname)?.id : undefined;
  const urlIndex = urlId ? items.findIndex((i) => i.id === urlId) : -1;

  const addressOf = useCallback(
    (id: string) => {
      const link = links?.index.get(id);
      return link ? `${links!.profileBase}${link.path}` : null;
    },
    [links],
  );

  const openAt = useCallback(
    (i: number) => {
      const address = linked ? addressOf(items[i]?.id) : null;
      if (address) {
        window.history.pushState(null, '', address);
        pushed.current = true;
      } else {
        setLocalIndex(i);
        setLocalOpen(true);
      }
    },
    [linked, addressOf, items],
  );

  const setIndex = useCallback(
    (i: number) => {
      const address = linked ? addressOf(items[i]?.id) : null;
      if (address) window.history.replaceState(null, '', address);
      else setLocalIndex(i);
    },
    [linked, addressOf, items],
  );

  const close = useCallback(() => {
    if (!linked) {
      setLocalOpen(false);
      return;
    }
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
      return;
    }
    // Arrived on the link directly: there is no earlier entry to go back to.
    const link = links!.index.get(items[urlIndex]?.id);
    const base = `${links!.profileBase}${tabPath(link?.tab ?? 'about')}`;
    window.history.replaceState(null, '', base || '/');
  }, [linked, links, items, urlIndex]);

  return {
    open: linked ? urlIndex >= 0 : localOpen,
    index: linked ? Math.max(urlIndex, 0) : localIndex,
    openAt,
    setIndex,
    close,
    // The link to copy for an item, on the profile's main address.
    linkFor: (id: string): string | undefined => {
      const link = links?.index.get(id);
      return linked && link ? `${links!.profileUrl}${link.path}` : undefined;
    },
  };
}
