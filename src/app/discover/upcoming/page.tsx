"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { useRouter } from "next/navigation";
import { tmdbService } from "@/services/tmdb.service";
import { useToggleWatchlist } from "@/hooks/useToggleWatchlist";
import { InfiniteScroll } from "@/components/ui/InfiniteScroll";
import { motion } from "framer-motion";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Globe, ArrowUpDown, ChevronDown, Check } from "lucide-react";

interface TmdbItem {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  media_type: "movie" | "tv";
  popularity?: number;
  release_date?: string;
  first_air_date?: string;
}

const LANGUAGES = [
  { value: "", label: "All Languages", shortLabel: "All" },
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "ml", label: "Malayalam" },
  { value: "ta", label: "Tamil" },
  { value: "te", label: "Telugu" },
  { value: "ko", label: "Korean" },
  { value: "ja", label: "Japanese" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
];

const SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most Anticipated", shortLabel: "Anticipated" },
  { value: "date.asc", label: "Soonest First", shortLabel: "Soonest" },
] as const;

function CompactDropdown({
  value,
  options,
  onChange,
  icon,
  isActive = false,
}: {
  value: string;
  options: readonly { value: string; label: string; shortLabel?: string }[];
  onChange: (val: string) => void;
  icon: React.ReactNode;
  isActive?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const current = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={wrapRef} className="relative w-full sm:w-auto">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full sm:w-auto inline-flex items-center justify-between sm:justify-start gap-1.5 h-8 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
          isActive
            ? "bg-[#2dd4bf]/15 border-[#2dd4bf]/40 text-[#2dd4bf]"
            : "bg-zinc-900/80 hover:bg-zinc-800/90 border-zinc-800/80 text-zinc-300 hover:text-white"
        }`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
          <span className="shrink-0 opacity-80">{icon}</span>
          <span className="truncate">{current.label}</span>
        </span>
        <ChevronDown
          size={13}
          className={`shrink-0 opacity-70 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 sm:left-auto sm:right-0 top-full mt-1.5 sm:min-w-[175px] max-h-64 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] rounded-xl bg-zinc-950/95 backdrop-blur-2xl border border-white/15 shadow-[0_14px_40px_rgba(0,0,0,0.9)] py-1 z-50 animate-in fade-in zoom-in-95 duration-100">
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value || "all"}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                  selected
                    ? "bg-[#2dd4bf]/15 text-[#2dd4bf] font-semibold"
                    : "text-zinc-300 hover:bg-white/5 hover:text-white font-medium"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {selected && <Check size={13} className="shrink-0 text-[#2dd4bf]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function UpcomingDiscoverPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useSelector((state: RootState) => state.auth);
  const toggleWatchlistMutation = useToggleWatchlist();

  const [mediaType, setMediaType] = useState<"all" | "movie" | "tv">("all");
  const [language, setLanguage] = useState("");
  const [sortBy, setSortBy] = useState<"popularity.desc" | "date.asc">("popularity.desc");
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const { minDate, maxDate } = useMemo(() => {
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const sixMonthsLater = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
    return {
      minDate: tomorrow.toISOString().split("T")[0],
      maxDate: sixMonthsLater.toISOString().split("T")[0],
    };
  }, []);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage: loadingMore,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ["upcoming-discover", mediaType, language, sortBy, minDate],
    queryFn: async ({ pageParam = 1 }) => {
      const movieParams: Record<string, string> = {
        type: "movie",
        "primary_release_date.gte": minDate,
        "primary_release_date.lte": maxDate,
        sort_by: sortBy === "date.asc" ? "primary_release_date.asc" : "popularity.desc",
        include_adult: "false",
        page: String(pageParam),
      };
      const tvParams: Record<string, string> = {
        type: "tv",
        "first_air_date.gte": minDate,
        "first_air_date.lte": maxDate,
        sort_by: sortBy === "date.asc" ? "first_air_date.asc" : "popularity.desc",
        include_adult: "false",
        page: String(pageParam),
      };

      if (sortBy === "date.asc" && !language) {
        movieParams.with_release_type = "2|3";
      }

      if (language) {
        movieParams.with_original_language = language;
        tvParams.with_original_language = language;
      }

      if (mediaType === "all") {
        const [movieRes, tvRes] = await Promise.all([
          tmdbService.discoverAdvanced(movieParams).catch(() => ({ results: [], total_pages: 1 })),
          tmdbService.discoverAdvanced(tvParams).catch(() => ({ results: [], total_pages: 1 })),
        ]);
        const movies = (movieRes.results || [])
          .filter((i: any) => i.poster_path)
          .map((i: any) => ({ ...i, media_type: "movie" as const }));
        const shows = (tvRes.results || [])
          .filter((i: any) => i.poster_path)
          .map((i: any) => ({ ...i, media_type: "tv" as const }));

        const merged = [...movies, ...shows].sort((a: TmdbItem, b: TmdbItem) => {
          if (sortBy === "date.asc") {
            const da = new Date(a.release_date || a.first_air_date || "9999-12-31").getTime();
            const db = new Date(b.release_date || b.first_air_date || "9999-12-31").getTime();
            return da - db;
          }
          return (b.popularity || 0) - (a.popularity || 0);
        });

        const maxPages = Math.max(movieRes.total_pages || 1, tvRes.total_pages || 1);
        return {
          results: merged,
          nextPage: pageParam < maxPages ? pageParam + 1 : undefined,
        };
      }

      const res = await tmdbService.discoverAdvanced(
        mediaType === "movie" ? movieParams : tvParams
      );
      const items = (res.results || [])
        .filter((i: any) => i.poster_path)
        .map((i: any) => ({ ...i, media_type: mediaType as "movie" | "tv" }));

      return {
        results: items,
        nextPage: pageParam < (res.total_pages || 1) ? pageParam + 1 : undefined,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    staleTime: 1000 * 60 * 30,
  });

  const items = useMemo(() => {
    const raw = data?.pages.flatMap((p) => p.results) || [];
    const seen = new Set<string>();
    return raw.filter((item: TmdbItem) => {
      const key = `${item.media_type}-${item.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [data]);

  const handleToggleWatchlist = async (e: React.MouseEvent, item: TmdbItem) => {
    e.stopPropagation();
    if (!user) return router.push("/login");

    const isShow = item.media_type === "tv";
    const watchlist = isShow ? user.watchlistShows || [] : user.watchlistMovies || [];
    const isAdded = watchlist.includes(item.id.toString());

    setTogglingId(item.id);
    try {
      await toggleWatchlistMutation.mutateAsync({
        tmdbId: item.id.toString(),
        mediaType: item.media_type,
        isAdded,
      });
    } catch (error) {
      console.error("Failed to update watchlist:", error);
    } finally {
      setTogglingId(null);
    }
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
      {/* Sticky Header */}
      <div className="sticky top-0 z-40 bg-[#050505]/90 backdrop-blur-xl pt-5 sm:pt-6 pb-3 sm:pb-4 px-4 border-b border-zinc-800/80 shadow-[0_10px_30px_rgba(0,0,0,0.7)]">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#2dd4bf]/25 to-transparent pointer-events-none" />

        <div className="w-full max-w-5xl mx-auto flex flex-col gap-3">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Back"
              className="group w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900/90 hover:bg-zinc-850 text-zinc-400 hover:text-white border border-zinc-800/90 hover:border-[#2dd4bf]/50 hover:shadow-[0_0_15px_rgba(45,212,191,0.18)] active:scale-95 transition-all duration-200 cursor-pointer shrink-0"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:-translate-x-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-white truncate">
                Upcoming
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5 font-medium">
                Movies &amp; series releasing in the next 6 months
              </p>
            </div>
          </div>

          {/* Balanced Mobile Grid / Single Desktop Row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="grid grid-cols-3 sm:inline-flex items-center p-0.5 rounded-xl bg-zinc-900/80 border border-zinc-800/80 w-full sm:w-auto">
              {(["all", "movie", "tv"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setMediaType(t)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center ${
                    mediaType === t
                      ? "bg-[#2dd4bf]/15 text-[#2dd4bf] border border-[#2dd4bf]/30"
                      : "text-zinc-400 hover:text-zinc-200 border border-transparent"
                  }`}
                >
                  {t === "all" ? "All" : t === "movie" ? "Movies" : "Series"}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
              <CompactDropdown
                value={language}
                options={LANGUAGES}
                onChange={setLanguage}
                icon={<Globe size={13} />}
                isActive={language !== ""}
              />
              <CompactDropdown
                value={sortBy}
                options={SORT_OPTIONS}
                onChange={(val) => setSortBy(val as "popularity.desc" | "date.asc")}
                icon={<ArrowUpDown size={13} />}
                isActive={sortBy === "date.asc"}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      <div className="w-full max-w-5xl mx-auto px-4 mt-6">
        {isLoading ? (
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
            {[...Array(18)].map((_, i) => (
              <div key={i} className="flex flex-col gap-2 animate-pulse">
                <div className="aspect-[2/3] w-full rounded-xl bg-zinc-800" />
                <div className="h-4 bg-zinc-800 rounded w-3/4 mt-1" />
                <div className="h-3 bg-zinc-800 rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <h3 className="text-lg font-semibold text-white mb-1">No upcoming titles found</h3>
            <p className="text-sm text-zinc-500">Try switching languages or media type.</p>
          </div>
        ) : (
          <InfiniteScroll
            hasMore={!!hasNextPage}
            isLoading={loadingMore}
            onLoadMore={() => fetchNextPage()}
          >
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
              {items.map((item, idx) => {
                const isShow = item.media_type === "tv";
                const watchlist = isShow ? user.watchlistShows || [] : user.watchlistMovies || [];
                const isAdded = watchlist.includes(item.id.toString());
                const isToggling = togglingId === item.id;
                const rawDate = item.release_date || item.first_air_date;
                const parsedDate = rawDate ? new Date(rawDate + "T00:00:00") : null;
                const currentYear = new Date().getFullYear();
                const formattedBadge = parsedDate
                  ? `${parsedDate.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}${parsedDate.getFullYear() > currentYear ? ` '${String(parsedDate.getFullYear()).slice(-2)}` : ""}`
                  : "";

                return (
                  <motion.div
                    key={`${item.media_type}-${item.id}`}
                    initial={{ opacity: 0, y: 18, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: 0.35,
                      delay: Math.min((idx % 12) * 0.03, 0.35),
                      ease: [0.21, 0.47, 0.32, 0.98],
                    }}
                    className="group cursor-pointer flex flex-col gap-2"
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
                  </motion.div>
                );
              })}
            </div>
          </InfiniteScroll>
        )}
      </div>
    </main>
  );
}
