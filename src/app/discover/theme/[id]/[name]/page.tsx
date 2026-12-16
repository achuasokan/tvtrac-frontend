"use client";

import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { useRouter, useParams } from "next/navigation";
import { tmdbService } from "@/services/tmdb.service";
import { useToggleWatchlist } from "@/hooks/useToggleWatchlist";
import { InfiniteScroll } from "@/components/ui/InfiniteScroll";
import { motion } from "framer-motion";
import { useInfiniteQuery } from "@tanstack/react-query";

interface TmdbItem {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  media_type: "movie" | "tv";
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
}

const SORT_OPTIONS = [
  { id: "popularity.desc", label: "Popular" },
  { id: "vote_average.desc", label: "Top Rated" },
  { id: "primary_release_date.desc", label: "Newest" },
  { id: "primary_release_date.asc", label: "Oldest" },
];

export default function ThemeDiscoverPage() {
  const router = useRouter();
  const params = useParams();
  const keywordId = params.id as string;
  const themeName = decodeURIComponent((params.name as string) || "Theme");

  const { user, isLoading: isAuthLoading } = useSelector((state: RootState) => state.auth);
  const toggleWatchlistMutation = useToggleWatchlist();

  const [mediaType, setMediaType] = useState<"all" | "movie" | "tv">("all");
  const [sortBy, setSortBy] = useState("popularity.desc");
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage: loadingMore,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ["theme-discover", keywordId, mediaType, sortBy],
    queryFn: async ({ pageParam = 1 }) => {
      if (mediaType === "all") {
        const [movieRes, tvRes] = await Promise.all([
          tmdbService.discoverByKeyword(keywordId, `page=${pageParam}&type=movie&sort_by=${sortBy}`).catch(() => ({ results: [], total_pages: 1 })),
          tmdbService.discoverByKeyword(keywordId, `page=${pageParam}&type=tv&sort_by=${sortBy}`).catch(() => ({ results: [], total_pages: 1 })),
        ]);
        const movies = (movieRes.results || []).filter((i: any) => i.poster_path).map((i: any) => ({ ...i, media_type: "movie" as const }));
        const shows = (tvRes.results || []).filter((i: any) => i.poster_path).map((i: any) => ({ ...i, media_type: "tv" as const }));

        const merged = [...movies, ...shows].sort((a: any, b: any) => {
          if (sortBy === "vote_average.desc") return (b.vote_average || 0) - (a.vote_average || 0);
          if (sortBy === "primary_release_date.desc") {
            return new Date(b.release_date || b.first_air_date || 0).getTime() - new Date(a.release_date || a.first_air_date || 0).getTime();
          }
          if (sortBy === "primary_release_date.asc") {
            return new Date(a.release_date || a.first_air_date || 0).getTime() - new Date(b.release_date || b.first_air_date || 0).getTime();
          }
          return (b.popularity || 0) - (a.popularity || 0);
        });

        const maxPages = Math.max(movieRes.total_pages || 1, tvRes.total_pages || 1);
        return {
          results: merged,
          nextPage: pageParam < maxPages ? pageParam + 1 : undefined,
        };
      }

      const res = await tmdbService.discoverByKeyword(keywordId, `page=${pageParam}&type=${mediaType}&sort_by=${sortBy}`);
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
    enabled: !!keywordId,
    staleTime: 1000 * 60 * 15,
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
        title: item.title || item.name,
        posterPath: item.poster_path || undefined,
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
          <div className="flex items-center justify-between gap-3">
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
                  {themeName}
                </h1>
                <p className="text-xs text-zinc-400 mt-0.5 font-medium">
                  Movies &amp; series matching this theme
                </p>
              </div>
            </div>
          </div>

          {/* Type & Sort Controls */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center p-0.5 rounded-xl bg-zinc-900/80 border border-zinc-800/80">
              {(["all", "movie", "tv"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setMediaType(t)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    mediaType === t
                      ? "bg-[#2dd4bf]/15 text-[#2dd4bf] border border-[#2dd4bf]/30"
                      : "text-zinc-400 hover:text-zinc-200 border border-transparent"
                  }`}
                >
                  {t === "all" ? "All" : t === "movie" ? "Movies" : "Series"}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden">
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortBy(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer border ${
                    sortBy === opt.id
                      ? "bg-white/10 text-white border-white/20"
                      : "bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 border-zinc-800/70"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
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
                <div className="h-3 bg-zinc-800 rounded w-1/4" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <h3 className="text-lg font-semibold text-white mb-1">No titles found</h3>
            <p className="text-sm text-zinc-500">Try switching between Movies and Series.</p>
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
              const year = (item.release_date || item.first_air_date || "").split("-")[0];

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

                    {item.vote_average ? (
                      <div className="absolute top-2 left-2 bg-black/70 backdrop-blur-md px-1.5 py-0.5 rounded border border-white/10 flex items-center gap-1 z-10">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-yellow-500" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        <span className="text-[10px] font-bold text-white">{item.vote_average.toFixed(1)}</span>
                      </div>
                    ) : null}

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
                    {year && (
                      <span className="text-[10px] text-zinc-500 font-medium block mt-0.5">
                        {year}
                      </span>
                    )}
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
