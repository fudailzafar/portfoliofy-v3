import { useInfiniteQuery } from '@tanstack/react-query';
import { useDebounce } from '@/hooks/useDebounce';

export type ExploreUser = {
  username: string;
  userImage: string | null;
  customImage: string | null;
  name: string | null;
  shortAbout: string | null;
  location: string | null;
  statusEmoji: string | null;
  statusText: string | null;
  statusUpdatedAt: string | null;
  updatedAt: string;
  createdAt: string;
};

export type ExploreSort = 'activity' | 'new' | 'a-z';

export function useExplore(query: string, sort: ExploreSort) {
  // Debounce the query to avoid spamming the API while typing
  const debouncedQuery = useDebounce(query, 300);

  return useInfiniteQuery({
    queryKey: ['explore', debouncedQuery, sort],
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams();
      if (debouncedQuery) params.set('q', debouncedQuery);
      if (sort) params.set('sort', sort);
      if (pageParam) params.set('cursor', pageParam as string);

      const response = await fetch(`/api/explore?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to fetch explore data');
      }

      const data = await response.json();

      // Artificial delay so the loading spinner is briefly visible
      await new Promise((resolve) => setTimeout(resolve, 600));

      return {
        users: data.users as ExploreUser[],
        nextCursor: data.nextCursor as string | null,
      };
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}
