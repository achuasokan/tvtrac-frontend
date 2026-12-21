"use client";

import { useState, useMemo, useEffect, useLayoutEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { useRouter } from "next/navigation";
import { useQueries } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { tmdbService } from "@/services/tmdb.service";
import { InfiniteScroll } from "@/components/ui/InfiniteScroll";
import { FRANCHISES, FranchiseDef } from "@/features/discover/data/franchises";

const BATCH_SIZE = 24;

interface FranchiseMeta {
  poster: string | null;
  countLabel: string | null;
}

async function fetchFranchiseMeta(f: FranchiseDef): Promise<FranchiseMeta> {
  try {
    if (f.type === "collection") {
      const ids = f.id
        .toString()
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const collections = await Promise.all(
        ids.map(async (id) => {
          if (id.startsWith("movie:")) {
            const movieId = id.replace("movie:", "");
            const details = await tmdbService.getTitleDetails("movie", movieId).catch(() => null);
            return details ? { parts: [details] } : null;
          }
          return tmdbService.getCollection(id).catch(() => null);
        })
      );

      let poster: string | null = null;
      let totalMovies = 0;

      for (const col of collections) {
        if (!col) continue;
        if (!poster && col.poster_path) {
          poster = `https://image.tmdb.org/t/p/w500${col.poster_path}`;
        }
        if (Array.isArray(col.parts)) {
          const validParts = col.parts.filter(
            (item: any) => item.release_date && item.poster_path
          );
          totalMovies += validParts.length;
          if (!poster) {
            const firstPart = validParts[0];
            if (firstPart) {
              poster = `https://image.tmdb.org/t/p/w500${firstPart.poster_path}`;
            }
          }
        }
      }

      return {
        poster,
        countLabel:
          totalMovies > 0
            ? `${totalMovies} ${totalMovies === 1 ? "Movie" : "Movies"}`
            : null,
      };
    }

    const data =
      f.type === "keyword"
        ? await tmdbService.discoverByKeyword(f.id, "type=movie")
        : await tmdbService.discoverByCompany(f.id, "type=movie");
    const firstWithPoster = data?.results?.find((item: any) => item.poster_path);
    const total = typeof data?.total_results === "number" ? data.total_results : 0;

    return {
      poster: firstWithPoster
        ? `https://image.tmdb.org/t/p/w500${firstWithPoster.poster_path}`
        : null,
      countLabel:
        total > 0 ? `${total > 40 ? "40+" : total} Titles` : null,
    };
  } catch {
    return { poster: null, countLabel: null };
  }
}

export default function FranchisesDirectoryPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useSelector((state: RootState) => state.auth);
  const [search, setSearch] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(BATCH_SIZE);
  const hasInitializedUrlRef = useRef(false);

  // Restore search & loaded batch limit from URL before paint on mount / back navigation
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q") || "";
    const limitParam = parseInt(params.get("limit") || "", 10);
    if (q) setSearch(q);
    if (!Number.isNaN(limitParam) && limitParam >= BATCH_SIZE) {
      setVisibleLimit(limitParam);
    }
    hasInitializedUrlRef.current = true;
  }, []);

  // Sync search & loaded batch limit to URL without triggering Next.js router navigation
  useEffect(() => {
    if (!hasInitializedUrlRef.current || typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (visibleLimit > BATCH_SIZE) params.set("limit", String(visibleLimit));
    const qs = params.toString() ? `?${params.toString()}` : "";
    if (window.location.search !== qs) {
      window.history.replaceState(null, "", `${window.location.pathname}${qs}`);
    }
  }, [search, visibleLimit]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setVisibleLimit(BATCH_SIZE);
  };

  const filteredFranchises = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return FRANCHISES;
    return FRANCHISES.filter((f) => f.name.toLowerCase().includes(q));
  }, [search]);

  const visibleFranchises = useMemo(
    () => filteredFranchises.slice(0, visibleLimit),
    [filteredFranchises, visibleLimit]
  );

  const hasMore = visibleLimit < filteredFranchises.length;

  // Fetch posters & counts only for currently visible franchises (cached per franchise)
  const metaQueries = useQueries({
    queries: visibleFranchises.map((f) => ({
      queryKey: ["franchise-meta-v4", f.type, f.id, f.name],
      queryFn: () => fetchFranchiseMeta(f),
      staleTime: 1000 * 60 * 60 * 24,
    })),
  });

  const handleLoadMore = () => {
    setVisibleLimit((prev) => Math.min(prev + BATCH_SIZE, filteredFranchises.length));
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
      <div className="sticky top-0 z-40 bg-[#050505]/90 backdrop-blur-xl pt-5 sm:pt-6 pb-3.5 sm:pb-4 px-4 border-b border-zinc-800/80 shadow-[0_10px_30px_rgba(0,0,0,0.7)]">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#2dd4bf]/25 to-transparent pointer-events-none" />

        <div className="w-full max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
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
                Universes &amp; Franchises
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5 font-medium">
                {FRANCHISES.length} iconic film sagas &amp; universes
              </p>
            </div>
          </div>

          {/* Search Franchises */}
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search franchises..."
              className="w-full h-9 pl-8 pr-8 rounded-xl bg-zinc-900/80 border border-zinc-800/80 focus:border-[#2dd4bf]/60 text-xs text-white placeholder-zinc-500 focus:outline-none transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2:3 Vertical Collection Poster Grid with Auto-Load InfiniteScroll */}
      <div className="w-full max-w-5xl mx-auto px-4 mt-6">
        {filteredFranchises.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <h3 className="text-lg font-semibold text-white mb-1">No matching franchises</h3>
            <p className="text-sm text-zinc-500">Try searching for another universe or collection.</p>
          </div>
        ) : (
          <InfiniteScroll
            hasMore={hasMore}
            isLoading={false}
            onLoadMore={handleLoadMore}
          >
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
              {visibleFranchises.map((franchise, idx) => {
                const meta = metaQueries[idx]?.data;

                return (
                  <motion.button
                    key={franchise.name}
                    type="button"
                    initial={{ opacity: 0, y: 16, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: 0.32,
                      delay: Math.min((idx % 12) * 0.03, 0.32),
                      ease: [0.21, 0.47, 0.32, 0.98],
                    }}
                    onClick={() =>
                      router.push(
                        `/discover/franchise/${franchise.type}/${franchise.id}/${encodeURIComponent(
                          franchise.name
                        )}`
                      )
                    }
                    className="group cursor-pointer flex flex-col gap-2 text-left"
                  >
                    {/* 2:3 Vertical Poster Frame */}
                    <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800/60 shadow-lg group-hover:scale-105 group-hover:border-white/25 group-hover:shadow-2xl transition-all duration-300">
                      {meta?.poster ? (
                        <img
                          src={meta.poster}
                          alt={franchise.name}
                          className="w-full h-full object-cover animate-in fade-in duration-300"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-zinc-800/60 to-zinc-950 animate-pulse" />
                      )}
                    </div>

                    {/* Name & Movie Count Below */}
                    <div className="min-w-0 w-full">
                      <h3 className="text-xs sm:text-sm font-bold text-zinc-200 truncate group-hover:text-white transition-colors">
                        {franchise.name}
                      </h3>
                      <span className="text-[10px] sm:text-[11px] text-zinc-500 font-medium block mt-0.5">
                        {meta?.countLabel || "Collection"}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </InfiniteScroll>
        )}
      </div>
    </main>
  );
}
