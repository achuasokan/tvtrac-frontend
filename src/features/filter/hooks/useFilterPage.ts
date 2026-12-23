"use client";

import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { useInfiniteQuery } from "@tanstack/react-query";
import { RootState } from "@/store";
import { tmdbService } from "@/services/tmdb.service";
import { useToggleWatchlist } from "@/hooks/useToggleWatchlist";
import {
  ANIME_GENRES,
  FilterMediaType,
  FilterTmdbItem,
  resolveWatchRegion,
} from "../data/filterCatalog";

function getUrlParam(key: string, defaultValue = ""): string {
  if (typeof window === "undefined") return defaultValue;
  return new URLSearchParams(window.location.search).get(key) || defaultValue;
}

/**
 * Manages Advanced Filter state, debounced inputs, TMDB infinite query pagination,
 * URL query parameter persistence, and watchlist toggles.
 */
export function useFilterPage() {
  const { user, isLoading: isAuthLoading } = useSelector((state: RootState) => state.auth);
  const router = useRouter();
  const toggleWatchlistMutation = useToggleWatchlist();

  const currentYear = new Date().getFullYear();
  const initialYearFrom = parseInt(getUrlParam("yearFrom", "1900"), 10);
  const initialYearTo = parseInt(getUrlParam("yearTo", currentYear.toString()), 10);

  const [type, setType] = useState<FilterMediaType>(() => {
    const param = getUrlParam("type", "tv");
    return param === "movie" || param === "anime" ? param : "tv";
  });

  const [yearRange, setYearRange] = useState<[number, number]>([initialYearFrom, initialYearTo]);
  const [debouncedYearRange, setDebouncedYearRange] = useState<[number, number]>([
    initialYearFrom,
    initialYearTo,
  ]);
  const [genre, setGenre] = useState<string>(() => getUrlParam("genre"));
  const [language, setLanguage] = useState<string>(() => getUrlParam("language"));
  const [provider, setProvider] = useState<string>(() => getUrlParam("provider"));
  const [status, setStatus] = useState<string>(() => getUrlParam("status"));
  const [minRating, setMinRating] = useState<string>(() => getUrlParam("minRating", "0"));
  const [maturity, setMaturity] = useState<string>(() => getUrlParam("maturity"));

  const [showFilters, setShowFilters] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedYearRange(yearRange), 500);
    return () => clearTimeout(timer);
  }, [yearRange]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(inputValue), 500);
    return () => clearTimeout(timer);
  }, [inputValue]);

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.push("/");
    }
  }, [user, isAuthLoading, router]);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage: isFetchingMore,
    isLoading,
    isError,
    refetch,
  } = useInfiniteQuery({
    queryKey: [
      "filter-results",
      type,
      debouncedYearRange[0],
      debouncedYearRange[1],
      genre,
      language,
      provider,
      status,
      minRating,
      maturity,
      debouncedQuery,
    ],
    queryFn: async ({ pageParam = 1 }) => {
      let response;

      if (debouncedQuery.trim() !== "") {
        response = await tmdbService.search(debouncedQuery, pageParam.toString());
      } else {
        const params: Record<string, string> = {
          type: type === "movie" ? "movie" : "tv",
          page: pageParam.toString(),
          sort_by: "popularity.desc",
        };

        if (minRating !== "0") {
          params["vote_average.gte"] = minRating;
          params["vote_count.gte"] = "10";
        }

        if (debouncedYearRange[0] > 1900 || debouncedYearRange[1] < currentYear) {
          if (type === "movie") {
            params["primary_release_date.gte"] = `${debouncedYearRange[0]}-01-01`;
            params["primary_release_date.lte"] = `${debouncedYearRange[1]}-12-31`;
          } else {
            params["first_air_date.gte"] = `${debouncedYearRange[0]}-01-01`;
            params["first_air_date.lte"] = `${debouncedYearRange[1]}-12-31`;
          }
        }

        if (type === "anime") {
          const selectedAnime = ANIME_GENRES.find((g) => g.id === genre);
          if (selectedAnime?.genreId) {
            params["with_genres"] = selectedAnime.genreId;
          } else if (genre) {
            params["with_genres"] = `16,${genre}`;
          } else {
            params["with_genres"] = "16";
          }
          params["with_original_language"] = language || "ja";
        } else {
          if (genre) params["with_genres"] = genre;
          if (language) params["with_original_language"] = language;
        }

        if (provider) {
          if (provider === "vivamax") {
            params["with_companies"] = "149142|8356";
          } else if (provider === "iwanttfc") {
            if (type === "tv") {
              params["with_networks"] = "154";
            } else {
              params["with_companies"] = "210507|111387|288435|162722";
            }
          } else {
            params["with_watch_providers"] = provider;
            params["watch_region"] = resolveWatchRegion(provider, language);
          }
        }

        if ((type === "tv" || type === "anime") && status) params["with_status"] = status;
        if (maturity) {
          params["certification_country"] = "US";
          params["certification"] = maturity;
        }

        response = await tmdbService.discoverAdvanced(params);
      }

      const targetMediaType = type === "anime" ? "tv" : type;
      const filtered =
        response.results?.filter(
          (item: any) =>
            item.poster_path &&
            item.media_type !== "person" &&
            (debouncedQuery.trim() === "" ||
              item.media_type === targetMediaType ||
              !item.media_type)
        ) || [];
      const mapped = filtered.map((item: any) => ({
        ...item,
        media_type: item.media_type || targetMediaType,
      }));

      return {
        results: mapped,
        nextPage: response.page < response.total_pages ? response.page + 1 : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage?.nextPage,
    initialPageParam: 1,
    staleTime: 1000 * 60 * 5,
  });

  const results = useMemo(() => {
    const raw = data?.pages.flatMap((page) => page?.results || []) || [];
    const seen = new Set<string>();
    return raw.filter((item: FilterTmdbItem) => {
      const key = `${item?.media_type || "item"}-${item?.id}`;
      if (!item?.id || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [data]);

  const pickIds = useMemo(() => results.map((item: FilterTmdbItem) => item.id), [results]);
  const pickMediaType: "movie" | "tv" = type === "movie" ? "movie" : "tv";
  const errorMsg = isError
    ? "TMDB servers are currently overloaded. Please try again in a moment."
    : null;

  const activeFilterCount = [
    debouncedYearRange[0] > 1900 || debouncedYearRange[1] < currentYear ? "year" : "",
    genre,
    language,
    provider,
    status,
    minRating !== "0" ? minRating : "",
    maturity,
  ].filter(Boolean).length;

  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams();
    if (type !== "tv") params.set("type", type);
    if (debouncedYearRange[0] > 1900) params.set("yearFrom", debouncedYearRange[0].toString());
    if (debouncedYearRange[1] < currentYear) params.set("yearTo", debouncedYearRange[1].toString());
    if (genre) params.set("genre", genre);
    if (language) params.set("language", language);
    if (provider) params.set("provider", provider);
    if (status && (type === "tv" || type === "anime")) params.set("status", status);
    if (minRating !== "0") params.set("minRating", minRating);
    if (maturity) params.set("maturity", maturity);

    const queryString = params.toString() ? `?${params.toString()}` : "";
    if (window.location.search !== queryString) {
      window.history.replaceState(null, "", `${window.location.pathname}${queryString}`);
    }
  }, [
    type,
    debouncedYearRange,
    currentYear,
    genre,
    language,
    provider,
    status,
    minRating,
    maturity,
  ]);

  const handleTypeChange = (nextType: FilterMediaType) => {
    setType(nextType);
    setGenre("");
    setStatus("");
    setMaturity("");
  };

  const handleClearFilters = () => {
    setYearRange([1900, currentYear]);
    setGenre("");
    setLanguage("");
    setProvider("");
    setStatus("");
    setMinRating("0");
    setMaturity("");
  };

  const handleToggleWatchlist = async (e: React.MouseEvent, item: FilterTmdbItem) => {
    e.stopPropagation();
    if (!user) return router.push("/login");

    const isShow = item.media_type === "tv";
    const watchlist = isShow ? user.watchlistShows || [] : user.watchlistMovies || [];
    const isAdded = watchlist.includes(item.id.toString());

    setTogglingId(item.id);
    try {
      await toggleWatchlistMutation.mutateAsync({
        tmdbId: item.id,
        mediaType: isShow ? "tv" : "movie",
        isAdded,
      });
    } catch (error) {
      console.error("Failed to toggle watchlist", error);
    } finally {
      setTogglingId(null);
    }
  };

  return {
    user,
    isAuthLoading,
    currentYear,
    type,
    handleTypeChange,
    yearRange,
    setYearRange,
    genre,
    setGenre,
    language,
    setLanguage,
    provider,
    setProvider,
    status,
    setStatus,
    minRating,
    setMinRating,
    maturity,
    setMaturity,
    showFilters,
    setShowFilters,
    inputValue,
    setInputValue,
    activeFilterCount,
    handleClearFilters,
    results,
    pickIds,
    pickMediaType,
    hasNextPage: Boolean(hasNextPage),
    isFetchingMore,
    fetchNextPage,
    isLoading,
    errorMsg,
    refetch,
    togglingId,
    handleToggleWatchlist,
  };
}
