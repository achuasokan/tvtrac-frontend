"use client";

import { useEffect, useLayoutEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { useSelector, useDispatch } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useToggleWatchlist } from "@/hooks/useToggleWatchlist";
import { setUser } from "@/store/slices/authSlice";
import { tmdbService } from "@/services/tmdb.service";
import { profileService } from "@/features/profile/api/profile.service";
import { FRANCHISES } from "@/features/discover/data/franchises";
import { api } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";

import { useQuery } from "@tanstack/react-query";

interface TmdbItem {
  id: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  profile_path?: string | null;
  media_type: "movie" | "tv" | "person";
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  known_for_department?: string;
  known_for_title?: string;
  gender?: number;
  known_for?: Array<{
    id: number;
    title?: string;
    name?: string;
    media_type?: string;
  }>;
}

function getPersonRoleLabel(person: TmdbItem): string | null {
  const dept = person.known_for_department?.trim();
  if (!dept) return null;

  const lower = dept.toLowerCase();
  if (lower === "acting") {
    return person.gender === 1 ? "Actress" : "Actor";
  }
  if (lower === "directing") return "Director";
  if (lower === "writing") return "Writer";
  if (lower === "production") return "Producer";
  if (lower === "sound") return "Music & Sound";
  if (lower === "camera") return "Cinematography";
  if (lower === "editing") return "Editor";
  if (lower === "creator") return "Creator";
  if (lower === "crew") return "Crew";

  return dept;
}

const carouselScrollCache = new Map<string, number>();

function Carousel({
  title,
  children,
  trackClassName,
  headerClassName = "mb-4",
  storageKey,
}: {
  title: React.ReactNode;
  children: React.ReactNode;
  trackClassName?: string;
  headerClassName?: string;
  storageKey?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastScrollLeftRef = useRef(0);
  const hasRestoredRef = useRef(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasDragged: false,
  });

  const updateScrollBounds = () => {
    const el = scrollRef.current;
    if (!el) return;
    lastScrollLeftRef.current = el.scrollLeft;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  // Restore saved horizontal scrollLeft before paint once children have layout width
  useLayoutEffect(() => {
    if (!storageKey || hasRestoredRef.current) return;
    const el = scrollRef.current;
    if (!el) return;

    const saved = carouselScrollCache.get(storageKey);
    if (!saved || saved <= 0) {
      hasRestoredRef.current = true;
      return;
    }

    if (el.scrollWidth > el.clientWidth) {
      el.scrollLeft = saved;
      lastScrollLeftRef.current = saved;
      hasRestoredRef.current = true;
      updateScrollBounds();
    }
  }, [children, storageKey]);

  // Save horizontal scrollLeft to in-memory Map on unmount
  useEffect(() => {
    if (!storageKey) return;
    return () => {
      carouselScrollCache.set(storageKey, lastScrollLeftRef.current);
    };
  }, [storageKey]);

  useEffect(() => {
    updateScrollBounds();
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateScrollBounds);
    observer.observe(el);
    window.addEventListener("resize", updateScrollBounds);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScrollBounds);
    };
  }, [children]);

  const scroll = (dir: "left" | "right") => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const amount = clientWidth * 0.75;
      scrollRef.current.scrollTo({
        left: scrollLeft + (dir === "left" ? -amount : amount),
        behavior: "smooth",
      });
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !scrollRef.current) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.pageX,
      scrollLeft: scrollRef.current.scrollLeft,
      hasDragged: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDown || !scrollRef.current) return;
    const delta = e.pageX - dragStateRef.current.startX;
    if (Math.abs(delta) > 5) {
      if (!dragStateRef.current.hasDragged) {
        dragStateRef.current.hasDragged = true;
        setIsDragging(true);
      }
      e.preventDefault();
      scrollRef.current.scrollLeft = dragStateRef.current.scrollLeft - delta;
    }
  };

  const stopDragging = () => {
    dragStateRef.current.isDown = false;
    setIsDragging(false);
    setTimeout(() => {
      dragStateRef.current.hasDragged = false;
    }, 0);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragStateRef.current.hasDragged) {
      e.preventDefault();
      e.stopPropagation();
      dragStateRef.current.hasDragged = false;
    }
  };

  const baseTrackClass =
    trackClassName ||
    "flex items-center gap-3 sm:gap-4 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pt-3 pb-4";

  return (
    <div className="relative">
      <div className={`flex items-center justify-between ${headerClassName}`}>
        {title}
      </div>
      <div className="relative group/carousel">
        {canScrollLeft && (
          <div className="hidden sm:flex items-center absolute inset-y-0 left-0 z-20 pointer-events-none opacity-0 group-hover/carousel:opacity-100 transition-opacity duration-200">
            <div className="absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-[#050505] via-[#050505]/70 to-transparent" />
            <button
              type="button"
              onClick={() => scroll("left")}
              aria-label="Scroll left"
              className="pointer-events-auto relative ml-1 w-9 h-9 rounded-full bg-zinc-900/90 hover:bg-zinc-800 backdrop-blur-md border border-white/15 hover:border-[#2dd4bf]/60 text-white hover:text-[#2dd4bf] shadow-[0_4px_20px_rgba(0,0,0,0.65)] flex items-center justify-center active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          </div>
        )}

        <div
          ref={scrollRef}
          onScroll={updateScrollBounds}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={stopDragging}
          onMouseLeave={stopDragging}
          onClickCapture={handleClickCapture}
          onDragStart={(e) => e.preventDefault()}
          className={`${baseTrackClass} ${isDragging
            ? "snap-none cursor-grabbing select-none"
            : "snap-x snap-mandatory sm:cursor-grab"
            }`}
        >
          {children}
        </div>

        {canScrollRight && (
          <div className="hidden sm:flex items-center justify-end absolute inset-y-0 right-0 z-20 pointer-events-none opacity-0 group-hover/carousel:opacity-100 transition-opacity duration-200">
            <div className="absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-[#050505] via-[#050505]/70 to-transparent" />
            <button
              type="button"
              onClick={() => scroll("right")}
              aria-label="Scroll right"
              className="pointer-events-auto relative mr-1 w-9 h-9 rounded-full bg-zinc-900/90 hover:bg-zinc-800 backdrop-blur-md border border-white/15 hover:border-[#2dd4bf]/60 text-white hover:text-[#2dd4bf] shadow-[0_4px_20px_rgba(0,0,0,0.65)] flex items-center justify-center active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DiscoverPage() {
  const { user, isLoading: isAuthLoading } = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const urlQuery = searchParams.get('q') || "";

  const [togglingId, setTogglingId] = useState<number | null>(null);

  const toggleWatchlistMutation = useToggleWatchlist();

  const [inputValue, setInputValue] = useState(urlQuery);
  const [searchResults, setSearchResults] = useState<TmdbItem[]>([]);
  const [isSearchLoading, setIsSearchLoading] = useState(false);

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // --- REACT QUERY FETCHES ---
  const { data: trendingData, isLoading: isTrendingLoading } = useQuery({
    queryKey: ['trending'],
    queryFn: async () => {
      const [tvData, movieData] = await Promise.all([
        tmdbService.getTrendingTv().catch(() => ({ results: [] })),
        tmdbService.getTrendingMovies().catch(() => ({ results: [] }))
      ]);
      const tvShows = tvData.results?.filter((item: any) => item.poster_path).map((item: any) => ({ ...item, media_type: 'tv' })) || [];
      const movies = movieData.results?.filter((item: any) => item.poster_path).map((item: any) => ({ ...item, media_type: 'movie' })) || [];
      return [...tvShows, ...movies];
    }
  });

  const { data: trendingPeople = [], isLoading: isTrendingPeopleLoading } = useQuery({
    queryKey: ['trending-people'],
    queryFn: async () => {
      const data = await tmdbService.getTrendingPeople().catch(() => ({ results: [] }));
      return (data?.results || []).filter((person: any) => person.profile_path);
    },
    staleTime: 1000 * 60 * 60 * 6, // 6 hours
  });

  const { data: upcomingItems = [], isLoading: isUpcomingLoading } = useQuery({
    queryKey: ['discover-upcoming'],
    queryFn: async () => {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const sixMonthsLater = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
      const minDate = tomorrow.toISOString().split('T')[0];
      const maxDate = sixMonthsLater.toISOString().split('T')[0];

      const [moviesData, tvData] = await Promise.all([
        tmdbService.discoverAdvanced({
          type: 'movie',
          'primary_release_date.gte': minDate,
          'primary_release_date.lte': maxDate,
          sort_by: 'popularity.desc',
          include_adult: 'false',
          page: '1',
        }).catch(() => ({ results: [] })),
        tmdbService.discoverAdvanced({
          type: 'tv',
          'first_air_date.gte': minDate,
          'first_air_date.lte': maxDate,
          sort_by: 'popularity.desc',
          include_adult: 'false',
          page: '1',
        }).catch(() => ({ results: [] })),
      ]);

      const movies = (moviesData?.results || [])
        .filter((i: any) => i.poster_path)
        .map((i: any) => ({ ...i, media_type: 'movie' as const }));
      const shows = (tvData?.results || [])
        .filter((i: any) => i.poster_path)
        .map((i: any) => ({ ...i, media_type: 'tv' as const }));

      return [...movies, ...shows]
        .sort((a: any, b: any) => (b.popularity || 0) - (a.popularity || 0))
        .slice(0, 14);
    },
    staleTime: 1000 * 60 * 60 * 6, // 6 hours
  });

  const [selectedSeedKey, setSelectedSeedKey] = useState<string | null>(null);
  const [isWatchedModalOpen, setIsWatchedModalOpen] = useState(false);

  const { data: watchedHistorySeedData } = useQuery({
    queryKey: ['because-you-watched-seeds', user?.id],
    queryFn: async () => {
      const history = await profileService.getWatchHistory(1, 20).catch(() => null);
      const rawItems: Array<{
        tmdbId: string | number;
        mediaType: 'movie' | 'tv';
        watchedEpisodes?: Array<{ season: number; episode: number }>;
      }> = Array.isArray(history?.items) ? history.items : [];

      if (rawItems.length === 0) return { seeds: [], allWatchedIds: [] as string[] };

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
        .filter((s): s is NonNullable<typeof s> => s !== null);

      return {
        seeds,
        allWatchedIds: rawItems.map((w) => String(w.tmdbId)),
      };
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 15,
  });

  const watchedSeeds = watchedHistorySeedData?.seeds || [];
  const activeSeed =
    watchedSeeds.find((s) => s.key === selectedSeedKey) || watchedSeeds[0] || null;

  const { data: becauseYouWatchedItems = [], isLoading: isBecauseYouWatchedLoading } = useQuery({
    queryKey: ['because-you-watched', activeSeed?.mediaType, activeSeed?.tmdbId],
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
        }));
    },
    enabled: !!activeSeed,
    staleTime: 1000 * 60 * 15,
  });

  // --- RECENT SEARCHES STATE & LOGIC ---
  const storageKey = user?.id ? `tvtrac_recent_searches_${user.id}` : "tvtrac_recent_searches";
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(Boolean(urlQuery));
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastHeaderScrollYRef = useRef(0);
  const headerIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (urlQuery.trim()) {
      setIsSearchOpen(true);
    }
  }, [urlQuery]);

  // Close recent searches floating dropdown (and collapse empty search) when clicking/tapping outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsInputFocused(false);
        if (!inputValue.trim()) {
          setIsSearchOpen(false);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [inputValue]);

  // Auto-hide sticky top header on mobile scroll (matching BottomNav hybrid behavior)
  useEffect(() => {
    const handleScroll = () => {
      if (window.innerWidth >= 768 || isSearchOpen || inputValue.trim()) {
        setIsHeaderVisible(true);
        return;
      }

      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastHeaderScrollYRef.current;
      const atBottom =
        currentY + window.innerHeight >= document.documentElement.scrollHeight - 40;

      if (currentY <= 32 || atBottom) {
        setIsHeaderVisible(true);
      } else if (delta > 6) {
        setIsHeaderVisible(false);
      } else if (delta < -6) {
        setIsHeaderVisible(true);
      }

      lastHeaderScrollYRef.current = currentY;

      if (headerIdleTimerRef.current) {
        clearTimeout(headerIdleTimerRef.current);
      }
      headerIdleTimerRef.current = setTimeout(() => {
        setIsHeaderVisible(true);
      }, 450);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (headerIdleTimerRef.current) {
        clearTimeout(headerIdleTimerRef.current);
      }
    };
  }, [isSearchOpen, inputValue]);

  // Safe client-side load (no SSR hydration mismatch) - Last 4 searches
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed.slice(0, 4));
        }
      } else {
        setRecentSearches([]);
      }
    } catch (err) {
      console.error("Failed to load recent searches", err);
    }
  }, [storageKey]);

  const addRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean || clean.length < 2) return;

    setRecentSearches((prev) => {
      const cleanLower = clean.toLowerCase();
      // Remove exact matches AND shorter prefixes (e.g. if typing "batman", remove "bat")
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
    setIsInputFocused(false);
  };

  const handleToggleWatchlist = async (e: React.MouseEvent, item: TmdbItem) => {
    e.stopPropagation();
    if (!user) return router.push("/login");

    const isShow = item.media_type === 'tv';
    const watchlist = isShow ? user.watchlistShows || [] : user.watchlistMovies || [];
    const isAdded = watchlist.includes(item.id.toString());

    setTogglingId(item.id);
    try {
      await toggleWatchlistMutation.mutateAsync({
        tmdbId: item.id,
        mediaType: isShow ? 'tv' : 'movie',
        isAdded
      });
    } catch (error) {
      console.error("Failed to toggle watchlist", error);
    } finally {
      setTogglingId(null);
    }
  };

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.push("/");
    }
  }, [user, isAuthLoading, router]);

  // Keep inputValue in sync if URL changes externally (e.g. Back button)
  useEffect(() => {
    setInputValue(urlQuery);
  }, [urlQuery]);

  // Debounce input value to URL
  useEffect(() => {
    if (inputValue.trim() === "") {
      router.replace(pathname, { scroll: false });
      return;
    }

    const timer = setTimeout(() => {
      const term = inputValue.trim();
      router.replace(`${pathname}?q=${encodeURIComponent(term)}`, { scroll: false });
      if (term.length >= 3) {
        addRecentSearch(term);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [inputValue, pathname, router]);

  // Fetch data based on URL query (Search)
  useEffect(() => {
    const controller = new AbortController();

    if (urlQuery.trim()) {
      const fetchSearch = async () => {
        try {
          setIsSearchLoading(true);
          const data = await tmdbService.search(urlQuery, 1, controller.signal);
          const filtered = data.results?.filter((item: any) =>
            (item.media_type === "person" && (item.profile_path || (item.known_for && item.known_for.length > 0))) ||
            (item.media_type !== "person" && item.poster_path)
          ) || [];
          setSearchResults(filtered);
          setHasMore(data.page < data.total_pages);
          setPage(1);
        } catch (error: any) {
          if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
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
      const filtered = data.results?.filter((item: any) =>
        (item.media_type === "person" && (item.profile_path || (item.known_for && item.known_for.length > 0))) ||
        (item.media_type !== "person" && item.poster_path)
      ) || [];
      setSearchResults(prev => {
        const existingKeys = new Set(prev.map(i => `${i.media_type}-${i.id}`));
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

  // Fetch backdrop images for both genres and studios
  const genreNames = [
    "K-Drama", "Action", "Comedy", "Sci-Fi", "Horror",
    "Romance", "Drama", "Animation", "Documentary",
    "Kids", "Mystery", "News", "Reality",
    "Sci-Fi & Fantasy", "Soap", "Talk", "War & Politics", "Western"
  ];

  const themes = [
    { name: "Based on a True Story", id: "9672" },
    { name: "Based on a Book", id: "818" },
    { name: "True Crime", id: "10714" },
    { name: "Time Travel", id: "4379" },
    { name: "Heist & Con", id: "10051" },
    { name: "Plot Twist", id: "10685" },
    { name: "Survival", id: "10349" },
    { name: "Dystopian", id: "4565" },
    { name: "Whodunit", id: "10718" },
    { name: "Cyberpunk", id: "12190" },
  ];

  const franchises = FRANCHISES.slice(0, 11);
  const allCategories = [...genreNames, ...franchises.map(f => f.name)];

  const topStudios = [
    { name: "Warner Bros. Pictures", id: 174 },
    { name: "Walt Disney Pictures", id: 2 },
    { name: "Universal Pictures", id: 33 },
    { name: "Marvel Studios", id: 420 },
    { name: "Sony Pictures", id: 34 },
    { name: "Paramount Pictures", id: 4 },
    { name: "A24", id: 41077 },
    { name: "Columbia Pictures", id: 5 },
    { name: "Pixar", id: 3 },
    { name: "Studio Ghibli", id: 10342 },
    { name: "DreamWorks Pictures", id: 7 },
    { name: "Lucasfilm Ltd.", id: 1 },
    { name: "20th Century Studios", id: 127928 },
    { name: "New Line Cinema", id: 12 },
    { name: "TriStar Pictures", id: 559 },
    { name: "Castle Rock Entertainment", id: 97 },
    { name: "Focus Features", id: 10146 },
    { name: "Searchlight Pictures", id: 43 },
  ];

  const { data: genreImages = {} } = useQuery({
    queryKey: ['genre-images-v2'],
    queryFn: async () => {
      const images: Record<string, string> = {};

      await Promise.all([
        ...genreNames.map(async (name) => {
          try {
            const data = await tmdbService.getGenreBackdrop(name);
            const firstWithBackdrop = data.results?.find((item: any) => item.backdrop_path);
            if (firstWithBackdrop) {
              images[name] = `https://image.tmdb.org/t/p/w780${firstWithBackdrop.backdrop_path}`;
            }
          } catch { }
        }),
        ...themes.map(async (t) => {
          try {
            const data = await tmdbService.discoverByKeyword(t.id, "type=movie");
            const firstWithBackdrop = data.results?.find((item: any) => item.backdrop_path);
            if (firstWithBackdrop) {
              images[t.name] = `https://image.tmdb.org/t/p/w780${firstWithBackdrop.backdrop_path}`;
            }
          } catch { }
        }),
        ...franchises.map(async (f) => {
          try {
            let data;
            if (f.type === 'collection') {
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
              data = f.type === 'keyword'
                ? await tmdbService.discoverByKeyword(f.id, "type=movie")
                : await tmdbService.discoverByCompany(f.id, "type=movie");
              const firstWithBackdrop = data.results?.find((item: any) => item.backdrop_path);
              if (firstWithBackdrop) {
                images[f.name] = `https://image.tmdb.org/t/p/w780${firstWithBackdrop.backdrop_path}`;
              }
            }
          } catch { }
        })
      ]);

      return images;
    },
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
  });

  const { data: studioLogos = {} } = useQuery({
    queryKey: ['studio-logos'],
    queryFn: async () => {
      const logos: Record<string, string> = {};
      await Promise.all(
        topStudios.map(async (studio) => {
          try {
            const data = await tmdbService.getCompany(studio.id);
            if (data && data.logo_path) {
              logos[studio.name] = `https://image.tmdb.org/t/p/w300${data.logo_path}`;
            } else {
              logos[studio.name] = 'error';
            }
          } catch (error) {
            logos[studio.name] = 'error';
          }
        })
      );
      return logos;
    },
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
  });

  // Replaced with React Query above

  const renderItemCard = (item: TmdbItem, idx: number = 0) => (
    <motion.div
      key={`${item.media_type}-${item.id}`}
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.35,
        delay: Math.min((idx % 12) * 0.03, 0.35),
        ease: [0.21, 0.47, 0.32, 0.98]
      }}
      className="group cursor-pointer flex flex-col gap-2"
      onClick={() => {
        if (urlQuery.trim()) {
          addRecentSearch(urlQuery.trim());
        }
        router.push(`/title/${item.media_type}/${item.id}`);
      }}
    >
      {/* Poster */}
      <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800/50 shadow-lg group-hover:scale-105 group-hover:shadow-2xl transition-all duration-300">
        <img
          src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
          alt={item.title || item.name}
          className="w-full h-full object-cover animate-in fade-in duration-300"
        />

        {/* Top Badges */}
        <div className="absolute top-2 left-2 flex gap-1.5 z-10">
          {item.vote_average ? (
            <div className="bg-black/70 backdrop-blur-md px-1.5 py-0.5 rounded border border-white/10 flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-yellow-500" viewBox="0 0 20 20" fill="currentColor">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="text-[10px] font-bold text-white">{item.vote_average.toFixed(1)}</span>
            </div>
          ) : null}
        </div>

        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-black/60 opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

        {/* Add Button - Always visible on mobile, hover-only on desktop */}
        {(() => {
          const isShow = item.media_type === 'tv';
          const watchlist = isShow ? user?.watchlistShows || [] : user?.watchlistMovies || [];
          const isAdded = watchlist.includes(item.id.toString());
          const isToggling = togglingId === item.id;

          return (
            <button
              type="button"
              disabled={isToggling}
              onClick={(e) => handleToggleWatchlist(e, item)}
              className={`absolute top-2 right-2 w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center transition-all duration-300 z-20 shadow-lg md:opacity-0 md:scale-75 md:group-hover:opacity-100 md:group-hover:scale-100 ${isAdded
                ? 'bg-green-500 hover:bg-green-600 text-white'
                : 'bg-white/90 hover:bg-white text-black'
                }`}
              title={isAdded ? "Remove from Watchlist" : "Add to Watchlist"}
            >
              {isToggling ? (
                <div className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-current/40 border-t-current rounded-full animate-spin" />
              ) : isAdded ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 sm:h-4 sm:w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 sm:h-4 sm:w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          );
        })()}
      </div>

      {/* Title */}
      <div>
        <h3 className="text-xs sm:text-sm font-bold text-zinc-200 truncate group-hover:text-white transition-colors">
          {item.title || item.name}
        </h3>
        <div className="flex items-center gap-1.5 mt-0.5">
          {urlQuery.trim() && (
            <>
              <span className="text-[9px] sm:text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
                {item.media_type === 'tv' ? 'TV Show' : 'Movie'}
              </span>
              <span className="w-1 h-1 rounded-full bg-zinc-700"></span>
            </>
          )}
          <span className="text-[10px] text-zinc-500 font-medium">
            {item.release_date ? item.release_date.split('-')[0] : (item.first_air_date ? item.first_air_date.split('-')[0] : '')}
          </span>
        </div>
      </div>
    </motion.div>
  );

  const renderPersonCard = (person: TmdbItem, showRole: boolean = true) => {
    const subtitle = showRole ? getPersonRoleLabel(person) : null;
    return (
      <div
        key={`person-${person.id}`}
        onClick={() => {
          if (urlQuery.trim()) {
            addRecentSearch(urlQuery.trim());
          }
          router.push(`/person/${person.id}`);
        }}
        className="shrink-0 w-24 sm:w-28 md:w-32 flex flex-col items-center text-center group/person cursor-pointer pt-2.5 pb-1 px-1 snap-start"
      >
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full overflow-hidden bg-zinc-900 border-2 border-zinc-800/80 group-hover/person:border-[#2dd4bf] group-hover/person:scale-105 shadow-xl group-hover/person:shadow-[0_0_20px_rgba(45,212,191,0.2)] transition-all duration-300 mb-2.5">
          {person.profile_path ? (
            <img
              src={`https://image.tmdb.org/t/p/w185${person.profile_path}`}
              alt={person.name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-600 bg-zinc-900">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 sm:h-12 sm:w-12" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
            </div>
          )}
        </div>
        <p className="text-xs sm:text-sm font-bold text-zinc-200 truncate w-full group-hover/person:text-[#2dd4bf] transition-colors">
          {person.name}
        </p>
        {subtitle && (
          <span className="text-[11px] sm:text-xs text-zinc-400 font-medium truncate w-full mt-0.5">
            {subtitle}
          </span>
        )}
      </div>
    );
  };

  if (isAuthLoading || !user) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen bg-[#050505]">
        <div className="h-8 w-8 rounded-full border-4 border-zinc-800 border-t-white animate-spin" />
      </div>
    );
  }

  return (
    <main className="flex-1 flex flex-col relative min-h-screen bg-[#050505] text-white pb-24 font-sans">

      {/* Compact Brand & Expandable Search Header */}
      <div
        className={`sticky top-0 z-40 bg-gradient-to-b from-[#050505] via-[#050505]/95 to-transparent pt-4 sm:pt-6 pb-3 sm:pb-4 px-4 transition-all duration-200 ease-out md:translate-y-0 md:opacity-100 ${
          isHeaderVisible || isSearchOpen || inputValue.trim()
            ? "translate-y-0 opacity-100"
            : "-translate-y-full opacity-0 pointer-events-none md:pointer-events-auto"
        }`}
      >
        <div ref={searchContainerRef} className="w-full max-w-5xl mx-auto relative flex flex-col">
          {!isSearchOpen && !inputValue.trim() ? (
            <div className="flex items-center justify-between h-11 sm:h-12">
              <span className="inline-flex items-baseline text-xl sm:text-2xl font-black tracking-tighter text-white select-none">
                tvtrac<span className="text-[#2dd4bf]">.</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsSearchOpen(true);
                    setIsInputFocused(true);
                    setTimeout(() => searchInputRef.current?.focus(), 40);
                  }}
                  aria-label="Open search"
                  title="Search"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 hover:border-[#2dd4bf]/50 text-zinc-300 hover:text-[#2dd4bf] flex items-center justify-center active:scale-95 transition-all cursor-pointer backdrop-blur-md"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-[18px] sm:w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/discover/filter")}
                  aria-label="Advanced Filters"
                  title="Advanced Filters"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 hover:border-[#2dd4bf]/50 text-zinc-300 hover:text-[#2dd4bf] flex items-center justify-center active:scale-95 transition-all cursor-pointer backdrop-blur-md"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-[18px] sm:w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                  </svg>
                </button>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl w-full mx-auto relative flex items-center animate-in fade-in duration-150">
              <div className="group relative flex-1 flex items-center bg-zinc-950/85 hover:bg-zinc-950/95 border border-zinc-800/90 focus-within:border-[#2dd4bf]/70 focus-within:shadow-[0_0_35px_rgba(45,212,191,0.25)] rounded-tl-2xl sm:rounded-tl-3xl rounded-br-2xl sm:rounded-br-3xl rounded-tr-sm rounded-bl-sm transition-all duration-300 backdrop-blur-xl shadow-2xl">
                <div className="absolute inset-y-0 left-3.5 sm:left-5 flex items-center pointer-events-none text-zinc-500 group-focus-within:text-[#2dd4bf] transition-colors duration-200">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search movies, TV shows, actors, directors..."
                  value={inputValue}
                  onFocus={() => setIsInputFocused(true)}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && inputValue.trim()) {
                      handleSelectRecentSearch(inputValue.trim());
                    } else if (e.key === "Escape" && !inputValue.trim()) {
                      setIsInputFocused(false);
                      setIsSearchOpen(false);
                    }
                  }}
                  className="w-full bg-transparent text-white py-2.5 sm:py-3.5 pl-11 sm:pl-14 pr-20 sm:pr-24 focus:outline-none text-sm sm:text-base placeholder:text-zinc-500 font-medium"
                />

                <div className="absolute inset-y-0 right-2 sm:right-2.5 flex items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (inputValue.length > 0) {
                        setInputValue("");
                        searchInputRef.current?.focus();
                      } else {
                        setIsInputFocused(false);
                        setIsSearchOpen(false);
                      }
                    }}
                    className="p-1.5 sm:p-2 text-zinc-500 hover:text-white rounded-lg hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
                    title={inputValue.length > 0 ? "Clear search" : "Close search"}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                  <div className="w-px h-5 sm:h-6 bg-zinc-800 mx-0.5"></div>

                  <button
                    type="button"
                    onClick={() => router.push("/discover/filter")}
                    className="cursor-pointer flex items-center justify-center p-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-[#2dd4bf] border border-zinc-700/80 hover:border-[#2dd4bf]/50 shadow-md active:scale-95 transition-all"
                    title="Advanced Filters"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 stroke-[2]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Recent Searches Floating Panel - Ultra-compact reversed cinema-ticket shape */}
          {(isSearchOpen || inputValue.trim()) && isInputFocused && !inputValue.trim() && (
            <div className="absolute top-full left-0 right-0 mt-1 z-50 bg-zinc-950/95 backdrop-blur-xl border border-zinc-800/90 rounded-tr-xl sm:rounded-tr-2xl rounded-bl-xl sm:rounded-bl-2xl rounded-tl-xs rounded-br-xs px-2 py-1.5 sm:px-2.5 sm:py-2 shadow-[0_8px_25px_rgba(0,0,0,0.85)] animate-in fade-in zoom-in-95 duration-150">
              {recentSearches.length > 0 ? (
                <>
                  <div className="flex items-center justify-between mb-1 px-0.5">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-2.5 w-2.5 text-[#2dd4bf]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Recent Searches
                    </span>
                    <button
                      type="button"
                      onClick={handleClearRecentSearches}
                      className="text-[9px] font-semibold text-zinc-500 hover:text-red-400 transition-colors cursor-pointer px-1 py-0.5 leading-none"
                    >
                      Clear All
                    </button>
                  </div>

                  {/* Ultra-compact single horizontal row (never wraps into 2 lines) */}
                  <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    {recentSearches.map((term) => (
                      <div
                        key={term}
                        onClick={() => handleSelectRecentSearch(term)}
                        className="group cursor-pointer flex-shrink-0 flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-tr-md rounded-bl-md rounded-tl-xs rounded-br-xs bg-zinc-900/90 hover:bg-zinc-850 border border-zinc-800/90 hover:border-[#2dd4bf]/50 text-[10px] text-zinc-300 hover:text-white transition-all duration-150 active:scale-95 shadow-sm"
                      >
                        <span className="max-w-[110px] sm:max-w-[160px] truncate font-medium leading-none">{term}</span>
                        <button
                          type="button"
                          onClick={(e) => handleRemoveRecentSearch(e, term)}
                          className="p-0.5 text-zinc-500 hover:text-red-400 hover:bg-white/5 rounded transition-colors cursor-pointer"
                          title={`Remove "${term}"`}
                          aria-label={`Remove "${term}"`}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-1 px-0.5">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1">
                      <span className="text-[11px]">🔥</span>
                      Trending Searches
                    </span>
                  </div>
                  {/* Ultra-compact single horizontal row */}
                  <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    {(trendingData || [])
                      .slice(0, 4)
                      .map((item: any) => item.title || item.name)
                      .filter(Boolean)
                      .map((term: string) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => handleSelectRecentSearch(term)}
                          className="group cursor-pointer flex-shrink-0 flex items-center px-2 py-0.5 rounded-tr-md rounded-bl-md rounded-tl-xs rounded-br-xs bg-zinc-900/90 hover:bg-zinc-850 border border-zinc-800/90 hover:border-[#2dd4bf]/50 text-[10px] text-zinc-300 hover:text-[#2dd4bf] transition-all duration-150 active:scale-95 shadow-sm"
                        >
                          <span className="max-w-[120px] sm:max-w-[180px] truncate font-medium leading-none">{term}</span>
                        </button>
                      ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Content Grid */}
      <div className="w-full max-w-5xl mx-auto px-4 mt-2">

        {/* Platforms Section */}
        {!urlQuery.trim() && (
          <div className="mb-10">
            <Carousel
              headerClassName="mb-6"
              trackClassName="flex items-center overflow-x-auto gap-4 pt-3 pb-4 -mx-4 px-4 sm:mx-0 sm:px-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
              title={
                <h3 className="text-xs sm:text-sm font-semibold text-zinc-400 uppercase tracking-[0.12em]">
                  Browse by Platform
                </h3>
              }
            >
              {[
                { id: 8, name: "Netflix", logoPath: "/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg" },
                { id: 9, name: "Prime Video", logoPath: "/pvske1MyAoymrs5bguRfVqYiM9a.jpg" },
                { id: 350, name: "Apple TV+", logoPath: "/mcbz1LgtErU9p4UdbZ0rG6RTWHX.jpg" },
                { id: 337, name: "Disney+", logoPath: "/97yvRBw1GzX7fXprcF80er19ot.jpg" },
                { id: 15, name: "Hulu", logoPath: "/bxBlRPEPpMVDc4jMhSrTf2339DW.jpg" },
                { id: 526, name: "AMC+", logoPath: "/ovmu6uot1XVvsemM2dDySXLiX57.jpg" },
                { id: 34, name: "MGM+", logoPath: "/ctiRpS16dlaTXQBSsiFncMrgWmh.jpg" },
                { id: 37, name: "Showtime", logoPath: "/h0ZYcYHicKQ4Ixm5nOjqvwni5NG.jpg" },
                { id: 1899, name: "Max", logoPath: "/jbe4gVSfRlbPTdESXhEKpornsfu.jpg" },
                { id: 386, name: "Peacock", logoPath: "/2aGrp1xw3qhwCYvNGAJZPdjfeeX.jpg" },
                { id: 531, name: "Paramount+", logoPath: "/h5DcR0J2EESLitnhR8xLG1QymTE.jpg" },
                { id: 283, name: "Crunchyroll", logoPath: "/fzN5Jok5Ig1eJ7gyNGoMhnLSCfh.jpg" },
                { id: 122, name: "Hotstar", logoPath: "/kVqjgpcwvDJOhCupjcLzwwtOp52.jpg" },
                { id: 43, name: "Starz", logoPath: "/yIKwylTLP1u8gl84Is7FItpYLGL.jpg" },
                { id: 510, name: "Discovery+", logoPath: "/eMTnWwNVtThkjvQA6zwxaoJG9NE.jpg" },
                { id: 99, name: "Shudder", logoPath: "/vEtdiYRPRbDCp1Tcn3BEPF1Ni76.jpg" },
                { id: 11, name: "MUBI", logoPath: "/x570VpH2C9EKDf1riP83rYc5dnL.jpg" },
                { id: 300, name: "Pluto TV", logoPath: "/dB8G41Q6tSL5NBisrIeqByfepBc.jpg" },
                { id: 344, name: "Rakuten Viki", logoPath: "/73uV3YooOA8gD9YQTXFj2XakZWA.jpg" },
              ].map(platform => (
                <button
                  key={platform.id}
                  onClick={() => router.push(`/discover/network/${platform.id}?name=${encodeURIComponent(platform.name)}`)}
                  className="flex-shrink-0 relative w-24 h-24 rounded-full overflow-hidden group hover:scale-105 transition-transform duration-300 border border-zinc-800/80 shadow-lg cursor-pointer bg-zinc-900"
                >
                  {/* Ambient Blurred Background (using the logo itself) */}
                  <img
                    src={`https://image.tmdb.org/t/p/w200${platform.logoPath}`}
                    className="absolute inset-0 w-full h-full object-cover filter blur-xl opacity-60 group-hover:opacity-90 transition-opacity duration-300 scale-150 bg-black"
                    alt=""
                  />

                  {/* Dark Overlay for contrast */}
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-transparent transition-colors duration-300 rounded-full" />

                  {/* Foreground Circular Logo */}
                  <div className="absolute inset-0 flex items-center justify-center z-10">
                    <img
                      src={`https://image.tmdb.org/t/p/w200${platform.logoPath}`}
                      className="w-14 h-14 rounded-full shadow-2xl border border-white/10 group-hover:scale-110 transition-transform duration-300 object-cover bg-black"
                      alt={platform.name}
                    />
                  </div>
                </button>
              ))}
            </Carousel>
          </div>
        )}

        {urlQuery.trim() && (
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white">
              Search Results
            </h2>
          </div>
        )}

        {(urlQuery.trim() ? isSearchLoading : isTrendingLoading) ? (
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
            {[...Array(12)].map((_, i) => (
              <div key={i} className="flex flex-col gap-2 animate-pulse">
                <div className="relative aspect-[2/3] w-full rounded-xl bg-zinc-800 shadow-lg" />
                <div>
                  <div className="h-4 bg-zinc-800 rounded w-3/4 mb-1.5 mt-1"></div>
                  <div className="h-3 bg-zinc-800 rounded w-1/4"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (urlQuery.trim() ? searchResults : trendingData || []).length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-zinc-700 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-xl font-bold text-white mb-2">No results found</h3>
            <p className="text-zinc-500">We couldn't find anything matching "{urlQuery}".</p>
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            {urlQuery.trim() ? (
              // Search Results (People + Titles)
              (() => {
                const peopleResults = searchResults.filter(item => item.media_type === "person");
                const mediaResults = searchResults.filter(item => item.media_type !== "person");

                return (
                  <div className="flex flex-col gap-8">
                    {/* People Section (Actors & Directors) */}
                    {peopleResults.length > 0 && (
                      <Carousel
                        storageKey="discover-search-people"
                        title={
                          <h3 className="text-base sm:text-lg font-bold text-zinc-200 flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 text-[#2dd4bf]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                            <span>People</span>
                            <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-zinc-800/80 text-zinc-400 border border-zinc-700/50">
                              {peopleResults.length}
                            </span>
                          </h3>
                        }
                      >
                        {peopleResults.map((person) => renderPersonCard(person, true))}
                      </Carousel>
                    )}

                    {/* Titles Grid (Movies & TV Shows) */}
                    {mediaResults.length > 0 && (
                      <div>
                        {peopleResults.length > 0 && (
                          <div className="flex items-center justify-between mb-4">
                            <h3 className="text-base sm:text-lg font-bold text-zinc-200 flex items-center gap-2">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                              </svg>
                              <span>Titles</span>
                              <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-zinc-800/80 text-zinc-400 border border-zinc-700/50">
                                {mediaResults.length}
                              </span>
                            </h3>
                          </div>
                        )}

                        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
                          {mediaResults.map((item, idx) => renderItemCard(item, idx))}

                          {/* Inline Load More Card */}
                          {hasMore && (
                            <div
                              onClick={handleLoadMore}
                              className={`group cursor-pointer flex flex-col items-center justify-center gap-3 aspect-[2/3] w-full rounded-xl bg-zinc-900 border border-zinc-800/50 shadow-lg hover:bg-zinc-800 hover:border-zinc-500 transition-all duration-300 ${isLoadingMore ? 'pointer-events-none opacity-80' : ''}`}
                            >
                              {isLoadingMore ? (
                                <div className="w-8 h-8 border-4 border-zinc-700 border-t-white rounded-full animate-spin" />
                              ) : (
                                <>
                                  <div className="w-12 h-12 rounded-full bg-zinc-800 group-hover:bg-zinc-700 flex items-center justify-center transition-colors">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-zinc-400 group-hover:text-white transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                                    </svg>
                                  </div>
                                  <span className="text-xs sm:text-sm font-bold text-zinc-400 group-hover:text-white transition-colors">Load More</span>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              // Dashboard View (Trending)
              <>
                {/* TV Shows Section */}
                {(trendingData || []).filter(item => item.media_type === "tv").length > 0 && (
                  <div>
                    <div className="flex items-center mb-4">
                      <button
                        type="button"
                        onClick={() => router.push('/discover/tv')}
                        className="group/heading inline-flex items-center text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white cursor-pointer"
                      >
                        <span>Trending Series</span>
                        <span className="hidden sm:inline-block max-w-0 opacity-0 group-hover/heading:max-w-[70px] group-hover/heading:opacity-100 group-hover/heading:pl-2.5 overflow-hidden whitespace-nowrap text-xs font-semibold tracking-normal text-[#2dd4bf] transition-all duration-300 ease-out">
                          See all
                        </span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="ml-1.5 h-4 w-4 sm:h-[18px] sm:w-[18px] text-zinc-400 group-hover/heading:text-[#2dd4bf] group-hover/heading:translate-x-0.5 transition-all duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
                      {(trendingData || []).filter(item => item.media_type === "tv").slice(0, 6).map((item, idx) => renderItemCard(item, idx))}
                    </div>
                  </div>
                )}

                {/* Movies Section */}
                {(trendingData || []).filter(item => item.media_type === "movie").length > 0 && (
                  <div>
                    <div className="flex items-center mb-4">
                      <button
                        type="button"
                        onClick={() => router.push('/discover/movies')}
                        className="group/heading inline-flex items-center text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white cursor-pointer"
                      >
                        <span>Trending Movies</span>
                        <span className="hidden sm:inline-block max-w-0 opacity-0 group-hover/heading:max-w-[70px] group-hover/heading:opacity-100 group-hover/heading:pl-2.5 overflow-hidden whitespace-nowrap text-xs font-semibold tracking-normal text-[#2dd4bf] transition-all duration-300 ease-out">
                          See all
                        </span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="ml-1.5 h-4 w-4 sm:h-[18px] sm:w-[18px] text-zinc-400 group-hover/heading:text-[#2dd4bf] group-hover/heading:translate-x-0.5 transition-all duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
                      {(trendingData || []).filter(item => item.media_type === "movie").slice(0, 6).map((item, idx) => renderItemCard(item, idx))}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Explore by Genre Section */}
            {!urlQuery.trim() && (
              <div className="mt-10 mb-10 space-y-10">

                {/* Because You Watched Section */}
                {activeSeed && (isBecauseYouWatchedLoading || becauseYouWatchedItems.length > 0) && (
                  <Carousel
                    storageKey="discover-because-watched"
                    title={
                      <h3 className="relative z-30 text-[15px] sm:text-xl font-semibold tracking-[-0.02em] text-white flex items-center gap-1.5 min-w-0 flex-nowrap">
                        <span className="shrink-0">Because you watched</span>
                        <div className="relative inline-flex min-w-0">
                          <button
                            type="button"
                            onClick={() => setIsWatchedModalOpen((prev) => !prev)}
                            className="inline-flex items-center gap-1 min-w-0 max-w-full text-[#2dd4bf] hover:text-[#5eead4] transition-colors cursor-pointer group/seed"
                          >
                            <span className="underline underline-offset-4 decoration-[#2dd4bf]/60 group-hover/seed:decoration-[#5eead4] truncate">
                              {activeSeed.title}
                            </span>
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className={`h-4 w-4 text-[#2dd4bf]/80 group-hover/seed:text-[#5eead4] transition-transform duration-200 shrink-0 ${isWatchedModalOpen ? "sm:rotate-180" : ""
                                }`}
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>

                          {/* Desktop Dropdown */}
                          {isWatchedModalOpen && (
                            <>
                              <div
                                className="hidden sm:block fixed inset-0 z-40"
                                onClick={() => setIsWatchedModalOpen(false)}
                              />
                              <div className="hidden sm:block absolute left-0 top-full mt-2 w-64 max-h-72 overflow-y-auto bg-zinc-950/85 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.9)] p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                                {watchedSeeds.map((seed) => {
                                  const isSelected = activeSeed.key === seed.key;
                                  return (
                                    <button
                                      key={seed.key}
                                      type="button"
                                      onClick={() => {
                                        setSelectedSeedKey(seed.key);
                                        setIsWatchedModalOpen(false);
                                      }}
                                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-sm transition-colors cursor-pointer ${isSelected
                                        ? "text-white font-bold bg-white/10"
                                        : "text-zinc-300 hover:text-white hover:bg-white/[0.06] font-medium"
                                        }`}
                                    >
                                      <span className="truncate">{seed.title}</span>
                                      {isSelected && (
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white shrink-0" viewBox="0 0 20 20" fill="currentColor">
                                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                        </svg>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </div>
                      </h3>
                    }
                  >
                    {isBecauseYouWatchedLoading
                      ? [...Array(6)].map((_, i) => (
                        <div key={i} className="w-[31%] sm:w-[155px] shrink-0 snap-start animate-pulse">
                          <div className="aspect-[2/3] w-full rounded-xl bg-zinc-800" />
                          <div className="h-3.5 bg-zinc-800 rounded w-3/4 mt-2" />
                        </div>
                      ))
                      : becauseYouWatchedItems.map((item: TmdbItem, idx: number) => (
                        <div key={`rec-${item.media_type}-${item.id}`} className="w-[31%] sm:w-[155px] shrink-0 snap-start">
                          {renderItemCard(item, idx)}
                        </div>
                      ))}
                  </Carousel>
                )}

                {/* Upcoming Section */}
                {(isUpcomingLoading || upcomingItems.length > 0) && (
                  <Carousel
                    storageKey="discover-upcoming"
                    title={
                      <button
                        type="button"
                        onClick={() => router.push('/discover/upcoming')}
                        className="group/heading inline-flex items-center py-1.5 -my-1.5 pr-3 text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white active:opacity-80 transition-opacity cursor-pointer"
                      >
                        <span>Upcoming</span>
                        <span className="hidden sm:inline-block max-w-0 opacity-0 group-hover/heading:max-w-[70px] group-hover/heading:opacity-100 group-hover/heading:pl-2.5 overflow-hidden whitespace-nowrap text-xs font-semibold tracking-normal text-[#2dd4bf] transition-all duration-300 ease-out">
                          See all
                        </span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="ml-1.5 h-4 w-4 sm:h-[18px] sm:w-[18px] text-zinc-400 group-hover/heading:text-[#2dd4bf] group-active/heading:text-[#2dd4bf] group-hover/heading:translate-x-0.5 group-active/heading:translate-x-0.5 transition-all duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    }
                  >
                    {isUpcomingLoading
                      ? [...Array(6)].map((_, i) => (
                        <div key={`upcoming-skel-${i}`} className="w-[31%] sm:w-[155px] shrink-0 snap-start animate-pulse">
                          <div className="aspect-[2/3] w-full rounded-xl bg-zinc-800" />
                          <div className="h-3.5 bg-zinc-800 rounded w-3/4 mt-2" />
                          <div className="h-2.5 bg-zinc-800/70 rounded w-1/3 mt-1.5" />
                        </div>
                      ))
                      : upcomingItems.map((item: any, idx: number) => {
                        const rawDate = item.release_date || item.first_air_date;
                        const parsedDate = rawDate ? new Date(rawDate + "T00:00:00") : null;
                        const currentYear = new Date().getFullYear();
                        const formattedBadge = parsedDate
                          ? `${parsedDate.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}${parsedDate.getFullYear() > currentYear ? ` '${String(parsedDate.getFullYear()).slice(-2)}` : ""}`
                          : "";
                        const isShow = item.media_type === "tv";
                        const watchlist = isShow ? user?.watchlistShows || [] : user?.watchlistMovies || [];
                        const isAdded = watchlist.includes(item.id.toString());
                        const isToggling = togglingId === item.id;

                        return (
                          <div
                            key={`upcoming-${item.media_type}-${item.id}`}
                            className="w-[31%] sm:w-[155px] shrink-0 snap-start group cursor-pointer flex flex-col gap-2"
                            onClick={() => router.push(`/title/${item.media_type}/${item.id}`)}
                          >
                            <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800/50 shadow-lg group-hover:scale-105 group-hover:shadow-2xl transition-all duration-300">
                              <img
                                src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                                alt={item.title || item.name}
                                className="w-full h-full object-cover animate-in fade-in duration-300"
                                loading="lazy"
                              />

                              {formattedBadge && (
                                <div className="absolute top-2 left-2 bg-black/75 backdrop-blur-md px-1.5 py-0.5 rounded border border-[#2dd4bf]/30 z-10">
                                  <span className="text-[10px] font-bold text-[#2dd4bf] tracking-wide">
                                    {formattedBadge}
                                  </span>
                                </div>
                              )}

                              <div className="absolute inset-0 bg-black/60 opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                              <button
                                type="button"
                                disabled={isToggling}
                                onClick={(e) => handleToggleWatchlist(e, item)}
                                className={`absolute top-2 right-2 w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center transition-all duration-300 z-20 shadow-lg md:opacity-0 md:scale-75 md:group-hover:opacity-100 md:group-hover:scale-100 ${
                                  isAdded
                                    ? "bg-green-500 hover:bg-green-600 text-white"
                                    : "bg-white/90 hover:bg-white text-black"
                                }`}
                                title={isAdded ? "Remove from Watchlist" : "Add to Watchlist"}
                              >
                                {isToggling ? (
                                  <div className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-current/40 border-t-current rounded-full animate-spin" />
                                ) : isAdded ? (
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 sm:h-4 sm:w-4" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                ) : (
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 sm:h-4 sm:w-4" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                                  </svg>
                                )}
                              </button>
                            </div>

                            <div>
                              <h3 className="text-xs sm:text-sm font-bold text-zinc-200 truncate group-hover:text-white transition-colors">
                                {item.title || item.name}
                              </h3>
                              <span className="text-[10px] text-zinc-500 font-medium block mt-0.5">
                                {item.media_type === "tv" ? "Series" : "Movie"}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                  </Carousel>
                )}

                {/* Genres */}
                <Carousel
                  storageKey="discover-genres"
                  title={
                    <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white">
                      Explore by Genre
                    </h3>
                  }
                >
                  <div className="contents [&:has(button:hover)_button:not(:hover)]:opacity-40 transition-all">
                    {genreNames.map(name => (
                      <button
                        key={name}
                        onClick={() => router.push(`/discover/genre/${encodeURIComponent(name)}`)}
                        className="cursor-pointer flex-shrink-0 snap-start w-32 sm:w-40 relative h-16 sm:h-20 rounded-xl bg-zinc-900 overflow-hidden flex items-center justify-center shadow transition-all duration-300 border border-zinc-800/80"
                      >
                        {genreImages[name] && (
                          <img
                            src={genreImages[name]}
                            alt={name}
                            className="absolute inset-0 w-full h-full object-cover opacity-60 transition-all duration-500"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-80 transition-opacity duration-300" />
                        <span className="relative z-10 font-bold text-[13px] sm:text-sm tracking-wide text-zinc-100 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] transition-transform duration-300">
                          {name}
                        </span>
                      </button>
                    ))}
                  </div>
                </Carousel>

                {/* Explore by Theme */}
                <Carousel
                  storageKey="discover-themes"
                  title={
                    <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white">
                      Explore by Theme
                    </h3>
                  }
                >
                  <div className="contents [&:has(button:hover)_button:not(:hover)]:opacity-40 transition-all">
                    {themes.map(theme => (
                      <button
                        key={theme.id}
                        onClick={() => router.push(`/discover/theme/${theme.id}/${encodeURIComponent(theme.name)}`)}
                        className="group/theme cursor-pointer flex-shrink-0 snap-start w-40 sm:w-48 relative h-[84px] sm:h-24 rounded-xl bg-zinc-900 overflow-hidden flex items-end justify-start p-3 text-left shadow-md transition-all duration-300 border border-zinc-800/80 hover:border-white/25"
                      >
                        {genreImages[theme.name] && (
                          <img
                            src={genreImages[theme.name]}
                            alt={theme.name}
                            className="absolute inset-0 w-full h-full object-cover opacity-75 group-hover/theme:opacity-90 group-hover/theme:scale-105 transition-all duration-500"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/10 transition-opacity duration-300" />
                        <span className="relative z-10 font-semibold text-xs sm:text-[13px] leading-snug tracking-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                          {theme.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </Carousel>

                {/* Franchises / Universes */}
                <Carousel
                  storageKey="discover-franchises"
                  title={
                    <button
                      type="button"
                      onClick={() => router.push('/discover/franchises')}
                      className="group/heading inline-flex items-center py-1.5 -my-1.5 pr-3 text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white active:opacity-80 transition-opacity cursor-pointer"
                    >
                      <span>Explore by Universe &amp; Franchise</span>
                      <span className="hidden sm:inline-block max-w-0 opacity-0 group-hover/heading:max-w-[70px] group-hover/heading:opacity-100 group-hover/heading:pl-2.5 overflow-hidden whitespace-nowrap text-xs font-semibold tracking-normal text-[#2dd4bf] transition-all duration-300 ease-out">
                        See all
                      </span>
                      <svg xmlns="http://www.w3.org/2000/svg" className="ml-1.5 h-4 w-4 sm:h-[18px] sm:w-[18px] text-zinc-400 group-hover/heading:text-[#2dd4bf] group-active/heading:text-[#2dd4bf] group-hover/heading:translate-x-0.5 group-active/heading:translate-x-0.5 transition-all duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  }
                >
                  <div className="contents [&:has(button:hover)_button:not(:hover)]:opacity-40 transition-all">
                    {franchises.map(franchise => (
                      <button
                        key={franchise.name}
                        onClick={() => router.push(`/discover/franchise/${franchise.type}/${franchise.id}/${encodeURIComponent(franchise.name)}`)}
                        className="cursor-pointer flex-shrink-0 snap-start w-32 sm:w-40 relative h-16 sm:h-20 rounded-2xl bg-zinc-900 overflow-hidden flex items-center justify-center shadow-lg transition-all duration-300 border border-zinc-800/80"
                      >
                        {genreImages[franchise.name] && (
                          <img
                            src={genreImages[franchise.name]}
                            alt={franchise.name}
                            className="absolute inset-0 w-full h-full object-cover opacity-70 transition-all duration-700"
                          />
                        )}
                        <div className="absolute inset-0 bg-black/30 transition-colors duration-300" />
                        <span className="relative z-10 font-black text-[13px] sm:text-[15px] tracking-wide uppercase text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)] transition-transform duration-300">
                          {franchise.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </Carousel>

                <Carousel
                  storageKey="discover-studios"
                  title={
                    <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white mb-2">
                      Top Studios
                    </h3>
                  }
                >
                  <div className="contents [&:has(button:hover)_button:not(:hover)]:opacity-40 transition-all">
                    {topStudios.map(studio => {
                      const invertLogos = [
                        "20th Century Studios",
                        "A24",
                        "Castle Rock Entertainment",
                        "Columbia Pictures",
                        "DreamWorks Pictures",
                        "Focus Features",
                        "Lucasfilm Ltd.",
                        "New Line Cinema",
                        "Paramount Pictures",
                        "Pixar",
                        "Searchlight Pictures",
                        "Sony Pictures",
                        "Studio Ghibli",
                        "TriStar Pictures",
                        "Walt Disney Pictures"
                      ];
                      const shouldInvert = invertLogos.includes(studio.name);

                      return (
                        <button
                          key={studio.name}
                          onClick={() => router.push(`/discover/studio/${studio.id}/${encodeURIComponent(studio.name)}`)}
                          className="cursor-pointer flex-shrink-0 snap-start relative flex items-center justify-center w-32 sm:w-40 h-16 sm:h-20 rounded-xl bg-gradient-to-br from-zinc-800/80 to-zinc-950 border border-zinc-700/50 transition-all duration-500 shadow-xl overflow-hidden"
                          aria-label={studio.name}
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 transition-opacity duration-500" />

                          {studioLogos[studio.name] === 'error' ? (
                            <span className="font-bold text-xl text-zinc-500">{studio.name.charAt(0)}</span>
                          ) : studioLogos[studio.name] ? (
                            <img
                              src={studioLogos[studio.name]}
                              alt={studio.name}
                              className={`relative z-10 w-[75%] h-[65%] object-contain drop-shadow-lg ${shouldInvert ? 'brightness-0 invert' : ''}`}
                            />
                          ) : (
                            <div className="w-5 h-5 rounded-full border-2 border-zinc-600 border-t-zinc-300 animate-spin opacity-50" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </Carousel>

                {/* Trending Actors & Directors */}
                {(isTrendingPeopleLoading || trendingPeople.length > 0) && (
                  <Carousel
                    storageKey="discover-trending-people"
                    title={
                      <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white">
                        Trending Actors &amp; Directors
                      </h3>
                    }
                  >
                    {isTrendingPeopleLoading
                      ? [...Array(8)].map((_, i) => (
                        <div key={`person-skel-${i}`} className="shrink-0 w-24 sm:w-28 md:w-32 flex flex-col items-center pt-2.5 pb-1 px-1 animate-pulse">
                          <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full bg-zinc-800 mb-2.5" />
                          <div className="h-3.5 w-16 bg-zinc-800 rounded mb-1" />
                          <div className="h-2.5 w-10 bg-zinc-800/70 rounded" />
                        </div>
                      ))
                      : trendingPeople.map((person: TmdbItem) => renderPersonCard(person, false))}
                  </Carousel>
                )}

              </div>
            )}
          </div>
        )}
      </div>

      {/* Because You Watched Bottom-Sheet Modal (Portal to body so it sits above Search, Cards, and BottomNav) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isWatchedModalOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="sm:hidden fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm flex items-end justify-center"
                onClick={() => setIsWatchedModalOpen(false)}
              >
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", damping: 30, stiffness: 320 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-lg max-h-[82vh] flex flex-col bg-zinc-950/88 backdrop-blur-2xl border-t border-x border-white/10 rounded-t-3xl shadow-[0_-12px_50px_rgba(0,0,0,0.95)] overflow-hidden pb-[env(safe-area-inset-bottom)]"
                >
                  {/* Drag Handle */}
                  <div className="flex justify-center pt-3 pb-1">
                    <div className="w-10 h-1 rounded-full bg-zinc-700" />
                  </div>

                  {/* Modal Header */}
                  <div className="flex items-start justify-between px-5 pt-2 pb-3 border-b border-white/5">
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-white">Because you watched …</h3>
                      <p className="text-xs text-zinc-400 mt-0.5">Pick a title to get more like it</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsWatchedModalOpen(false)}
                      className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors cursor-pointer"
                      aria-label="Close"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

                  {/* Watched Titles List */}
                  <div className="overflow-y-auto p-3 space-y-1.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    {watchedSeeds.map((seed) => {
                      const isSelected = activeSeed?.key === seed.key;
                      return (
                        <button
                          key={seed.key}
                          type="button"
                          onClick={() => {
                            setSelectedSeedKey(seed.key);
                            setIsWatchedModalOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 p-2.5 rounded-2xl text-left transition-all cursor-pointer ${isSelected ? "bg-white/10" : "hover:bg-white/[0.05]"
                            }`}
                        >
                          <div className="w-11 aspect-[2/3] rounded-lg overflow-hidden bg-zinc-900 shrink-0 border border-white/10">
                            {seed.posterPath ? (
                              <img
                                src={`https://image.tmdb.org/t/p/w185${seed.posterPath}`}
                                alt={seed.title}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-zinc-600">
                                —
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-white truncate">{seed.title}</p>
                            <p className="text-xs text-zinc-400 mt-0.5">
                              {seed.mediaType === "tv" ? "Series" : "Movie"}
                              {seed.year ? ` • ${seed.year}` : ""}
                            </p>
                            <p className="text-[11px] text-zinc-400 font-medium mt-0.5">
                              {seed.statusLabel}
                            </p>
                          </div>

                          {isSelected && (
                            <div className="w-6 h-6 rounded-full bg-white text-black flex items-center justify-center shrink-0 shadow">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

    </main>
  );
}
