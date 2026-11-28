import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery, type QueryKey } from '@tanstack/react-query';

export interface SearchSuggestion {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  href?: string;
}

export type LoadSuggestions = (keyword: string, signal: AbortSignal, limit: number) => Promise<SearchSuggestion[]>;

const SEARCH_SUGGESTION_LIMIT = 5;

interface UseSearchSuggestionsOptions {
  keyword: string;
  active: boolean;
  paused: boolean;
  queryKey: QueryKey;
  loadSuggestions: LoadSuggestions;
}

// Chờ người dùng ngừng gõ rồi tải gợi ý cho từ khóa.
export function useSearchSuggestions({ keyword, active, paused, queryKey, loadSuggestions }: UseSearchSuggestionsOptions) {
  const [settledKeyword, setSettledKeyword] = useState('');

  useEffect(() => {
    if (!active || paused) return;
    const timer = window.setTimeout(() => setSettledKeyword(keyword), 300);
    return () => window.clearTimeout(timer);
  }, [active, keyword, paused]);

  const query = useQuery({
    queryKey: [...queryKey, 'suggestions', settledKeyword],
    queryFn: ({ signal }) => loadSuggestions(settledKeyword, signal, SEARCH_SUGGESTION_LIMIT),
    enabled: active && keyword === settledKeyword,
    placeholderData: keepPreviousData,
  });

  return {
    suggestions: active ? query.data ?? [] : [],
    isLoading: keyword !== settledKeyword || query.isFetching,
    isError: query.isError,
  };
}
