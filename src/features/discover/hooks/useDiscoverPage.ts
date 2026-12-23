"use client";

import { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { RootState } from "@/store";
import { useToggleWatchlist } from "@/hooks/useToggleWatchlist";
import { tmdbService } from "@/services/tmdb.service";
import { profileService } from "@/features/profile/api/profile.service";
import { api } from "@/lib/api";
import { FRANCHISES } from "../data/franchises";
import {
  DISCOVER_THEMES,
  DiscoverTmdbItem,
  GENRE_NAMES,
  TOP_STUDIOS,
  WatchedSeed,
} from "../data/discoverCatalog";

export function useDiscoverPage() {
  const { user, isLoading: isAuthLoading } = useSelector((state: RootState) => state.auth);
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const toggleWatchlistMutation = useToggleWatchlist();

  const urlQuery = searchParams.get("q") || "";

  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [inputValue, setInputValue] = useState(urlQuery);
  const [searchResults, setSearchResults] = useState<DiscoverTmdbItem[]>([]);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [selectedSeedKey, setSelectedSeedKey] = useState<string | null>(null);
  const [isWatchedModalOpen, setIsWatchedModalOpen] = useState(false);

  const storageKey = user?.id ? `tvtrac_recent_searches_${user.id}` : "tvtrac_recent_searches";
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const flagshipFranchises = FRANCHISES.slice(0, 11);

  const { data: trendingData, isLoading: isTrendingLoading } = useQuery({
    queryKey: ["trending"],
    queryFn: async () => {
      const [tvData, movieData] = await Promise.all([
        tmdbService.getTrendingTv().catch(() => ({ results: [] })),
        tmdbService.getTrendingMovies().catch(() => ({ results: [] })),
      ]);
      const tvShows =
        tvData.results
          ?.filter((item: any) => item.poster_path)
          .map((item: any) => ({ ...item, media_type: "tv" })) || [];
      const movies =
        movieData.results
          ?.filter((item: any) => item.poster_path)
          .map((item: any) => ({ ...item, media_type: "movie" })) || [];
      return [...tvShows, ...movies] as DiscoverTmdbItem[];
    },
  });

  const { data: trendingPeople = [], isLoading: isTrendingPeopleLoading } = useQuery({
    queryKey: ["trending-people"],
    queryFn: async () => {
      const data = await tmdbService.getTrendingPeople().catch(() => ({ results: [] }));
      return (data?.results || []).filter((person: any) => person.profile_path) as DiscoverTmdbItem[];
    },
    staleTime: 1000 * 60 * 60 * 6,
  });

  const { data: upcomingItems = [], isLoading: isUpcomingLoading } = useQuery({
    queryKey: ["discover-upcoming"],
    queryFn: async () => {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const sixMonthsLater = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
      const minDate = tomorrow.toISOString().split("T")[0];
      const maxDate = sixMonthsLater.toISOString().split("T")[0];

      const [moviesData, tvData] = await Promise.all([
        tmdbService
          .discoverAdvanced({
            type: "movie",
            "primary_release_date.gte": minDate,
            "primary_release_date.lte": maxDate,
            sort_by: "popularity.desc",
            include_adult: "false",
            page: "1",
          })
          .catch(() => ({ results: [] })),
        tmdbService
          .discoverAdvanced({
            type: "tv",
            "first_air_date.gte": minDate,
            "first_air_date.lte": maxDate,
            sort_by: "popularity.desc",
            include_adult: "false",
            page: "1",
          })
          .catch(() => ({ results: [] })),
      ]);

      const movies = (moviesData?.results || [])
        .filter((i: any) => i.poster_path)
        .map((i: any) => ({ ...i, media_type: "movie" as const }));
      const shows = (tvData?.results || [])
        .filter((i: any) => i.poster_path)
        .map((i: any) => ({ ...i, media_type: "tv" as const }));

      return [...movies, ...shows]
        .sort((a: any, b: any) => (b.popularity || 0) - (a.popularity || 0))
        .slice(0, 14) as DiscoverTmdbItem[];
    },
    staleTime: 1000 * 60 * 60 * 6,
  });

  const { data: watchedHistorySeedData } = useQuery({
    queryKey: ["because-you-watched-seeds", user?.id],
    queryFn: async () => {
      const history = await profileService.getWatchHistory(1, 20).catch(() => null);
      const rawItems: Array<{
        tmdbId: string | number;
        mediaType: "movie" | "tv";
        watchedEpisodes?: Array<{ season: number; episode: number }>;
      }> = Array.isArray(history?.items) ? history.items : [];

      if (rawItems.length === 0) return { seeds: [] as WatchedSeed[], allWatchedIds: [] as string[] };

      const top12 = rawItems.slice(0, 12);
      const batchRes = await api
        .post("/tmdb/batch", {
          items: top12.map((i) => ({ tmdbId: String(i.tmdbId), mediaType: i.mediaType })),
        })
        .catch(() => ({ data: {} }));
      const detailsMap: Record<string, any> = batchRes?.data || {};

      const seeds = top12
        .map((item) => {
          const mediaType = item.mediaType === "movie" ? ("movie" as const) : ("tv" as const);
          const key = `${mediaType}-${item.tmdbId}`;
          const d = detailsMap[key];
          const title = d?.title || d?.name;
          if (!title) return null;
          const year = (d?.release_date || d?.first_air_date || "").slice(0, 4);
          const lastEp =
            mediaType === "tv" && item.watchedEpisodes && item.watchedEpisodes.length > 0
              ? item.watchedEpisodes[item.watchedEpisodes.length - 1]
              : null;

          return {
            key,
            tmdbId: String(item.tmdbId),
            mediaType,
            title,
            year,
            posterPath: d?.poster_path || null,
            statusLabel:
              mediaType === "movie"
                ? "Watched"
                : lastEp
                  ? `S${lastEp.season} E${lastEp.episode}`
                  : "Watched",
          };
        })
        .filter((s): s is WatchedSeed => s !== null);

      return {
        seeds,
        allWatchedIds: rawItems.map((w) => String(w.tmdbId)),
      };
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 15,
  });

  const watchedSeeds = watchedHistorySeedData?.seeds || [];
  const activeSeed = watchedSeeds.find((s) => s.key === selectedSeedKey) || watchedSeeds[0] || null;

  const { data: becauseYouWatchedItems = [], isLoading: isBecauseYouWatchedLoading } = useQuery({
    queryKey: ["because-you-watched", activeSeed?.mediaType, activeSeed?.tmdbId],
    queryFn: async () => {
      if (!activeSeed) return [];
      const details = await tmdbService.getTitleDetails(activeSeed.mediaType, activeSeed.tmdbId);
      const rawRecs = details?.recommendations?.results?.length
        ? details.recommendations.results
        : details?.similar?.results || [];

      const excludedIds = new Set([
        ...(user?.watchlistShows || []).map(String),
        ...(user?.watchlistMovies || []).map(String),
        ...(watchedHistorySeedData?.allWatchedIds || []),
        activeSeed.tmdbId,
      ]);

      return rawRecs
        .filter((item: any) => item.poster_path && !excludedIds.has(String(item.id)))
        .slice(0, 12)
        .map((item: any) => ({
          ...item,
          media_type: item.media_type || activeSeed.mediaType,
        })) as DiscoverTmdbItem[];
    },
    enabled: !!activeSeed,
    staleTime: 1000 * 60 * 15,
  });

  const { data: genreImages = {} } = useQuery({
    queryKey: ["genre-images-v2"],
    queryFn: async () => {
      const images: Record<string, string> = {};

      await Promise.all([
        ...GENRE_NAMES.map(async (name) => {
          try {
            const data = await tmdbService.getGenreBackdrop(name);
            const firstWithBackdrop = data.results?.find((item: any) => item.backdrop_path);
            if (firstWithBackdrop) {
              images[name] = `https://image.tmdb.org/t/p/w780${firstWithBackdrop.backdrop_path}`;
            }
          } catch {}
        }),
        ...DISCOVER_THEMES.map(async (t) => {
          try {
            const data = await tmdbService.discoverByKeyword(t.id, "type=movie");
            const firstWithBackdrop = data.results?.find((item: any) => item.backdrop_path);
            if (firstWithBackdrop) {
              images[t.name] = `https://image.tmdb.org/t/p/w780${firstWithBackdrop.backdrop_path}`;
            }
          } catch {}
        }),
        ...flagshipFranchises.map(async (f) => {
          try {
            let data;
            if (f.type === "collection") {
              const ids = f.id.toString().split(",");
              data = await tmdbService.getCollection(ids[0].trim());
              if (data && data.backdrop_path) {
                images[f.name] = `https://image.tmdb.org/t/p/w780${data.backdrop_path}`;
              } else if (data && data.parts && data.parts.length > 0) {
                const firstWithBackdrop = data.parts.find((item: any) => item.backdrop_path);
                if (firstWithBackdrop) {
                  images[f.name] = `https://image.tmdb.org/t/p/w780${firstWithBackdrop.backdrop_path}`;
                }
              }
            } else {
              data =
                f.type === "keyword"
                  ? await tmdbService.discoverByKeyword(f.id, "type=movie")
                  : await tmdbService.discoverByCompany(f.id, "type=movie");
              const firstWithBackdrop = data.results?.find((item: any) => item.backdrop_path);
              if (firstWithBackdrop) {
                images[f.name] = `https://image.tmdb.org/t/p/w780${firstWithBackdrop.backdrop_path}`;
              }
            }
          } catch {}
        }),
      ]);

      return images;
    },
    staleTime: 1000 * 60 * 60 * 24,
  });

  const { data: studioLogos = {} } = useQuery({
    queryKey: ["studio-logos"],
    queryFn: async () => {
      const logos: Record<string, string> = {};
      await Promise.all(
        TOP_STUDIOS.map(async (studio) => {
          try {
            const data = await tmdbService.getCompany(studio.id);
            if (data && data.logo_path) {
              logos[studio.name] = `https://image.tmdb.org/t/p/w300${data.logo_path}`;
            } else {
              logos[studio.name] = "error";
            }
          } catch {
            logos[studio.name] = "error";
          }
        })
      );
      return logos;
    },
    staleTime: 1000 * 60 * 60 * 24,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed.slice(0, 4));
          return;
        }
      }
      setRecentSearches([]);
    } catch (err) {
      console.error("Failed to load recent searches", err);
    }
  }, [storageKey]);

  const addRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean || clean.length < 2) return;

    setRecentSearches((prev) => {
      const cleanLower = clean.toLowerCase();
      const filtered = prev.filter((item) => {
        const itemLower = item.toLowerCase();
        if (itemLower === cleanLower) return false;
        if (cleanLower.startsWith(itemLower) || itemLower.startsWith(cleanLower)) {
          return false;
        }
        return true;
      });
      const updated = [clean, ...filtered].slice(0, 4);
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch (err) {
        console.error("Failed to save recent search", err);
      }
      return updated;
    });
  };

  const handleRemoveRecentSearch = (e: React.MouseEvent, term: string) => {
    e.stopPropagation();
    setRecentSearches((prev) => {
      const updated = prev.filter((item) => item !== term);
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch (err) {
        console.error("Failed to remove recent search", err);
      }
      return updated;
    });
  };

  const handleClearRecentSearches = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRecentSearches([]);
    try {
      localStorage.removeItem(storageKey);
    } catch (err) {
      console.error("Failed to clear recent searches", err);
    }
  };

  const handleSelectRecentSearch = (term: string) => {
    setInputValue(term);
    router.replace(`${pathname}?q=${encodeURIComponent(term)}`, { scroll: false });
    addRecentSearch(term);
  };

  const handleToggleWatchlist = async (e: React.MouseEvent, item: DiscoverTmdbItem) => {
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

  const isInWatchlist = (item: DiscoverTmdbItem) => {
    const isShow = item.media_type === "tv";
    const watchlist = isShow ? user?.watchlistShows || [] : user?.watchlistMovies || [];
    return watchlist.includes(item.id.toString());
  };

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.push("/");
    }
  }, [user, isAuthLoading, router]);

  useEffect(() => {
    setInputValue(urlQuery);
  }, [urlQuery]);

  const addRecentSearchRef = useRef(addRecentSearch);
  addRecentSearchRef.current = addRecentSearch;

  useEffect(() => {
    if (inputValue.trim() === "") {
      router.replace(pathname, { scroll: false });
      return;
    }

    const timer = setTimeout(() => {
      const term = inputValue.trim();
      router.replace(`${pathname}?q=${encodeURIComponent(term)}`, { scroll: false });
      if (term.length >= 3) {
        addRecentSearchRef.current(term);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [inputValue, pathname, router]);

  useEffect(() => {
    const controller = new AbortController();

    if (urlQuery.trim()) {
      const fetchSearch = async () => {
        try {
          setIsSearchLoading(true);
          const data = await tmdbService.search(urlQuery, 1, controller.signal);
          const filtered =
            data.results?.filter(
              (item: any) =>
                (item.media_type === "person" &&
                  (item.profile_path || (item.known_for && item.known_for.length > 0))) ||
                (item.media_type !== "person" && item.poster_path)
            ) || [];
          setSearchResults(filtered);
          setHasMore(data.page < data.total_pages);
          setPage(1);
        } catch (error: any) {
          if (error.name !== "CanceledError" && error.name !== "AbortError") {
            console.error("Failed to search:", error);
          }
        } finally {
          setIsSearchLoading(false);
        }
      };
      fetchSearch();
    } else {
      setSearchResults([]);
    }

    return () => controller.abort();
  }, [urlQuery]);

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) return;
    const nextPage = page + 1;
    setIsLoadingMore(true);
    try {
      const data = await tmdbService.search(urlQuery, nextPage);
      const filtered =
        data.results?.filter(
          (item: any) =>
            (item.media_type === "person" &&
              (item.profile_path || (item.known_for && item.known_for.length > 0))) ||
            (item.media_type !== "person" && item.poster_path)
        ) || [];
      setSearchResults((prev) => {
        const existingKeys = new Set(prev.map((i) => `${i.media_type}-${i.id}`));
        const newItems = filtered.filter((i: any) => !existingKeys.has(`${i.media_type}-${i.id}`));
        return [...prev, ...newItems];
      });
      setHasMore(data.page < data.total_pages);
      setPage(nextPage);
    } catch (error) {
      console.error("Failed to load more:", error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  return {
    user,
    isAuthLoading,
    urlQuery,
    inputValue,
    setInputValue,
    searchResults,
    isSearchLoading,
    hasMore,
    isLoadingMore,
    handleLoadMore,
    togglingId,
    isInWatchlist,
    handleToggleWatchlist,
    trendingData,
    isTrendingLoading,
    trendingPeople,
    isTrendingPeopleLoading,
    upcomingItems,
    isUpcomingLoading,
    watchedSeeds,
    activeSeed,
    setSelectedSeedKey,
    isWatchedModalOpen,
    setIsWatchedModalOpen,
    becauseYouWatchedItems,
    isBecauseYouWatchedLoading,
    flagshipFranchises,
    genreImages,
    studioLogos,
    recentSearches,
    addRecentSearch,
    handleRemoveRecentSearch,
    handleClearRecentSearches,
    handleSelectRecentSearch,
  };
}
