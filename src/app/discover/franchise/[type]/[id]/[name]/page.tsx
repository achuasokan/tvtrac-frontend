"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  GitCommitHorizontal,
  LayoutGrid,
  SlidersHorizontal,
} from "lucide-react";
import { useFranchiseTimeline } from "@/features/discover/hooks/useFranchiseTimeline";
import {
  FocusRequest,
  FranchiseMediaFilter,
  FranchiseSortOrder,
  FranchiseStatusFilter,
  FranchiseViewMode,
  isUpcomingItem,
  itemKey,
  withAlpha,
} from "@/features/discover/utils/franchiseTimeline";
import { FranchiseHero, NextUpSummary } from "@/features/discover/components/FranchiseHero";
import { DesktopProjectorTimeline } from "@/features/discover/components/DesktopProjectorTimeline";
import { MobileProjectorTimeline } from "@/features/discover/components/MobileProjectorTimeline";
import { FranchiseCardsGrid } from "@/features/discover/components/FranchiseCardsGrid";

const STATUS_OPTIONS: readonly { value: FranchiseStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unwatched", label: "Unwatched" },
  { value: "watched", label: "Watched" },
];

const MEDIA_OPTIONS: readonly { value: FranchiseMediaFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "movie", label: "Movies" },
  { value: "tv", label: "Series" },
];

const ORDER_OPTIONS: readonly { value: FranchiseSortOrder; label: string }[] = [
  { value: "oldest", label: "Oldest First" },
  { value: "newest", label: "Newest First" },
];

export default function FranchiseTimelinePage() {
  const router = useRouter();
  const params = useParams();
  const type = params.type as string;
  const entityId = params.id as string;
  const franchiseName = decodeURIComponent(params.name as string);

  const [viewMode, setViewMode] = useState<FranchiseViewMode>("timeline");
  const [statusFilter, setStatusFilter] = useState<FranchiseStatusFilter>("all");
  const [mediaFilter, setMediaFilter] = useState<FranchiseMediaFilter>("all");
  const [sortOrder, setSortOrder] = useState<FranchiseSortOrder>("oldest");
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const [highlightedKey, setHighlightedKey] = useState<string | null>(null);

  const filterMenuRef = useRef<HTMLDivElement>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const hasInitializedUrlRef = useRef(false);

  const {
    user,
    today,
    results,
    heroMeta,
    yearSpan,
    releasedCount,
    upcomingCount,
    hasMovies,
    hasSeries,
    countNoun,
    accentColor,
    parentUniverse,
    watchedMap,
    togglingIds,
    watchedCount,
    handleToggleWatched,
    fetchNextPage,
    hasNextPage,
    loadingMore,
    isLoading,
    isFetching,
  } = useFranchiseTimeline(type, entityId, franchiseName);

  // Restore view mode, filters, and order from URL before paint
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const paramView = sp.get("view");
    const paramStatus = sp.get("status");
    const paramMedia = sp.get("media");
    const paramOrder = sp.get("order");

    if (paramView === "cards") setViewMode("cards");
    if (paramStatus === "unwatched" || paramStatus === "watched") {
      setStatusFilter(paramStatus);
    }
    if (paramMedia === "movie" || paramMedia === "tv") {
      setMediaFilter(paramMedia);
    }
    if (paramOrder === "newest") {
      setSortOrder("newest");
    }
    hasInitializedUrlRef.current = true;
  }, []);

  // Sync view mode, filters, and order back to URL
  useEffect(() => {
    if (!hasInitializedUrlRef.current || typeof window === "undefined") return;
    const sp = new URLSearchParams();
    if (viewMode === "cards") sp.set("view", "cards");
    if (statusFilter !== "all") sp.set("status", statusFilter);
    if (mediaFilter !== "all") sp.set("media", mediaFilter);
    if (sortOrder !== "oldest") sp.set("order", sortOrder);

    const qs = sp.toString() ? `?${sp.toString()}` : "";
    if (window.location.search !== qs) {
      window.history.replaceState(null, "", `${window.location.pathname}${qs}`);
    }
  }, [viewMode, statusFilter, mediaFilter, sortOrder]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 100);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Industry-standard click-outside + Escape handling for the filter dropdown
  useEffect(() => {
    if (!isFilterMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(event.target as Node)) {
        setIsFilterMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsFilterMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFilterMenuOpen]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const sagaIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    results.forEach((item, idx) => map.set(itemKey(item), idx + 1));
    return map;
  }, [results]);

  const nextUpItem = useMemo<NextUpSummary | null>(() => {
    if (!user || releasedCount === 0 || watchedCount >= releasedCount) return null;
    for (let i = 0; i < results.length; i++) {
      const item = results[i];
      if (isUpcomingItem(item, today)) continue;
      const key = itemKey(item);
      if (!watchedMap[key]) {
        return {
          key,
          index: i + 1,
          title: item.title || item.name || "Untitled",
          year: (item.release_date || item.first_air_date || "").slice(0, 4),
          posterPath: item.poster_path || null,
        };
      }
    }
    return null;
  }, [user, results, today, releasedCount, watchedMap, watchedCount]);

  const showMediaFilter = hasMovies && hasSeries;
  const effectiveStatusFilter: FranchiseStatusFilter = user ? statusFilter : "all";
  const effectiveMediaFilter: FranchiseMediaFilter = showMediaFilter ? mediaFilter : "all";

  const filteredResults = useMemo(() => {
    const filtered = results.filter((item) => {
      const key = itemKey(item);
      const isUpcoming = isUpcomingItem(item, today);
      const isWatched = !isUpcoming && !!watchedMap[key];
      if (effectiveStatusFilter === "watched" && !isWatched) return false;
      if (effectiveStatusFilter === "unwatched" && (isWatched || isUpcoming)) return false;
      if (effectiveMediaFilter !== "all" && item.media_type !== effectiveMediaFilter) {
        return false;
      }
      return true;
    });

    return sortOrder === "newest" ? [...filtered].reverse() : filtered;
  }, [results, today, watchedMap, effectiveStatusFilter, effectiveMediaFilter, sortOrder]);

  const activeFilterCount =
    (effectiveStatusFilter !== "all" ? 1 : 0) +
    (effectiveMediaFilter !== "all" ? 1 : 0) +
    (sortOrder !== "oldest" ? 1 : 0);
  const hasActiveControls = activeFilterCount > 0;
  const isFilteredList = effectiveStatusFilter !== "all" || effectiveMediaFilter !== "all";

  const handleViewModeChange = (nextMode: FranchiseViewMode) => {
    if (nextMode === viewMode) return;
    setViewMode(nextMode);
  };

  const handleJumpToNextUp = (key: string) => {
    if (statusFilter === "watched") setStatusFilter("all");
    if (mediaFilter !== "all") setMediaFilter("all");
    setFocusRequest({ key, nonce: Date.now() });
    setHighlightedKey(key);

    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedKey(null);
      highlightTimerRef.current = null;
    }, 2600);
  };

  const handleResetFilters = () => {
    setStatusFilter("all");
    setMediaFilter("all");
    setSortOrder("oldest");
    setIsFilterMenuOpen(false);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center bg-[#050505] text-white min-h-screen">
        <div className="h-9 w-9 rounded-full border-4 border-zinc-800 border-t-[#2dd4bf] animate-spin shadow-[0_0_15px_rgba(45,212,191,0.35)]" />
        <p className="mt-4 text-[#2dd4bf]/90 font-bold tracking-[0.25em] uppercase text-xs">
          Loading Collection...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white relative pb-28 md:pb-32 outline-none">
      {/* Top Navigation Bar */}
      <div
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
          isScrolled ? "bg-[#050505]/95 backdrop-blur-md" : "bg-transparent"
        }`}
      >
        <div className="h-16 md:h-20 px-4 sm:px-6 flex items-center justify-between max-w-[2000px] mx-auto">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Back"
            className="group w-10 h-10 flex items-center justify-center rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900/90 hover:bg-zinc-850 text-zinc-400 hover:text-white border border-zinc-800/90 hover:border-[#2dd4bf]/50 hover:shadow-[0_0_15px_rgba(45,212,191,0.18)] active:scale-95 transition-all duration-200 cursor-pointer shrink-0 outline-none focus:outline-none focus:ring-0 backdrop-blur-md"
          >
            <ArrowLeft className="w-5 h-5 text-zinc-400 group-hover:text-white group-hover:-translate-x-0.5 transition-transform duration-200" />
          </button>

          <h2
            className={`text-sm sm:text-base font-bold tracking-widest uppercase text-white transition-opacity duration-300 truncate max-w-[55vw] ${
              isScrolled ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          >
            {franchiseName}
          </h2>

          <div className="w-10 shrink-0" />
        </div>
      </div>

      {/* Collection / Franchise Info Hero */}
      <FranchiseHero
        type={type}
        franchiseName={franchiseName}
        heroMeta={heroMeta}
        accentColor={accentColor}
        totalCount={results.length}
        releasedCount={releasedCount}
        upcomingCount={upcomingCount}
        hasMore={!!hasNextPage}
        countNoun={countNoun}
        yearSpan={yearSpan}
        isSignedIn={!!user}
        watchedCount={watchedCount}
        nextUpItem={nextUpItem}
        onJumpToNextUp={handleJumpToNextUp}
        parentUniverse={parentUniverse}
      />

      {/* Section Header + Filter/Order Dropdown + Timeline / Cards Toggle */}
      <div className="px-4 sm:px-8 md:px-16 max-w-[2000px] mx-auto mt-4 sm:mt-8 md:mt-10">
        <div className="flex items-center justify-between gap-2 sm:gap-4 mb-4 md:mb-4">
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <div
              className="h-6 sm:h-8 w-1 sm:w-1.5 rounded-full shrink-0 transition-colors duration-500 shadow-[0_0_15px_rgba(255,255,255,0.1)]"
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 0 15px ${withAlpha(accentColor, 0.55)}`,
              }}
            />
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight truncate">
                {sortOrder === "newest" ? "Newest First" : "Timeline Order"}
              </h2>
              {isFilteredList && (
                <span className="text-xs font-semibold text-zinc-400 tabular-nums shrink-0">
                  ({filteredResults.length}/{results.length})
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Filter & Order Dropdown */}
            <div ref={filterMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsFilterMenuOpen((prev) => !prev)}
                aria-expanded={isFilterMenuOpen}
                aria-haspopup="true"
                aria-label="Filter and sort titles"
                className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-tl-lg rounded-br-lg rounded-tr-[3px] rounded-bl-[3px] border text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
                  hasActiveControls
                    ? ""
                    : "bg-zinc-900/85 border-white/10 text-zinc-400 hover:text-white"
                }`}
                style={
                  hasActiveControls
                    ? {
                        backgroundColor: withAlpha(accentColor, 0.16),
                        borderColor: withAlpha(accentColor, 0.45),
                        color: accentColor,
                      }
                    : undefined
                }
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Filter</span>
                {activeFilterCount > 0 && (
                  <span
                    className="px-1.5 py-0.5 rounded text-[10px] leading-none font-bold"
                    style={{ backgroundColor: withAlpha(accentColor, 0.22) }}
                  >
                    {activeFilterCount}
                  </span>
                )}
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-150 ${
                    isFilterMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isFilterMenuOpen && (
                <div className="absolute -right-[132px] sm:right-0 top-full mt-2 w-64 max-w-[calc(100vw-2rem)] bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm shadow-[0_12px_40px_rgba(0,0,0,0.9)] p-2.5 z-50">
                  {user && (
                    <div className="pb-2 mb-2 border-b border-zinc-800/80">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-1 mb-1.5">
                        Watch Status
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        {STATUS_OPTIONS.map((option) => {
                          const isActive = statusFilter === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => setStatusFilter(option.value)}
                              className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                                isActive
                                  ? ""
                                  : "text-zinc-400 hover:text-white hover:bg-zinc-900 border-transparent"
                              }`}
                              style={
                                isActive
                                  ? {
                                      backgroundColor: withAlpha(accentColor, 0.16),
                                      borderColor: withAlpha(accentColor, 0.45),
                                      color: accentColor,
                                    }
                                  : undefined
                              }
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {showMediaFilter && (
                    <div className="pb-2 mb-2 border-b border-zinc-800/80">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-1 mb-1.5">
                        Format
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        {MEDIA_OPTIONS.map((option) => {
                          const isActive = mediaFilter === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => setMediaFilter(option.value)}
                              className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                                isActive
                                  ? ""
                                  : "text-zinc-400 hover:text-white hover:bg-zinc-900 border-transparent"
                              }`}
                              style={
                                isActive
                                  ? {
                                      backgroundColor: withAlpha(accentColor, 0.16),
                                      borderColor: withAlpha(accentColor, 0.45),
                                      color: accentColor,
                                    }
                                  : undefined
                              }
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-1 mb-1">
                      Order
                    </p>
                    <div className="space-y-0.5">
                      {ORDER_OPTIONS.map((option) => {
                        const isActive = sortOrder === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                              setSortOrder(option.value);
                              setIsFilterMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                              isActive
                                ? "font-bold"
                                : "text-zinc-300 hover:bg-zinc-900 hover:text-white font-medium"
                            }`}
                            style={
                              isActive
                                ? {
                                    backgroundColor: withAlpha(accentColor, 0.16),
                                    color: accentColor,
                                  }
                                : undefined
                            }
                          >
                            <span>{option.label}</span>
                            {isActive && <Check className="w-3.5 h-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {hasActiveControls && (
                    <div className="mt-2 pt-2 border-t border-zinc-800/80">
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="w-full py-1.5 rounded-lg text-[11px] font-semibold text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer"
                      >
                        Reset Filters
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Compact View Toggle */}
            <div
              role="tablist"
              aria-label="Collection view mode"
              className="inline-flex items-center gap-0.5 p-0.5 rounded-tl-lg rounded-br-lg rounded-tr-[3px] rounded-bl-[3px] bg-zinc-900/85 border border-white/10 backdrop-blur-md shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "timeline"}
                onClick={() => handleViewModeChange("timeline")}
                className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-tl-md rounded-br-md rounded-tr-[2px] rounded-bl-[2px] text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === "timeline"
                    ? "border"
                    : "text-zinc-400 hover:text-white border border-transparent"
                }`}
                style={
                  viewMode === "timeline"
                    ? {
                        backgroundColor: withAlpha(accentColor, 0.16),
                        borderColor: withAlpha(accentColor, 0.45),
                        color: accentColor,
                      }
                    : undefined
                }
              >
                <GitCommitHorizontal className="w-3.5 h-3.5" />
                <span>Timeline</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "cards"}
                onClick={() => handleViewModeChange("cards")}
                className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-tl-md rounded-br-md rounded-tr-[2px] rounded-bl-[2px] text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === "cards"
                    ? "border"
                    : "text-zinc-400 hover:text-white border border-transparent"
                }`}
                style={
                  viewMode === "cards"
                    ? {
                        backgroundColor: withAlpha(accentColor, 0.16),
                        borderColor: withAlpha(accentColor, 0.45),
                        color: accentColor,
                      }
                    : undefined
                }
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards</span>
              </button>
            </div>
          </div>
        </div>

        {filteredResults.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center rounded-xl border border-zinc-800/70 bg-zinc-950/60">
            <h3 className="text-base sm:text-lg font-semibold text-white mb-1">
              No matching titles
            </h3>
            <p className="text-xs sm:text-sm text-zinc-500 mb-4">
              Try changing your watch status or format filter.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors"
              style={{
                backgroundColor: withAlpha(accentColor, 0.14),
                borderColor: withAlpha(accentColor, 0.45),
                color: accentColor,
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === "timeline" ? (
          <>
            <DesktopProjectorTimeline
              scrollCacheKey={`${type}:${entityId}`}
              today={today}
              results={filteredResults}
              accentColor={accentColor}
              isSignedIn={!!user}
              watchedMap={watchedMap}
              togglingIds={togglingIds}
              onToggleWatched={handleToggleWatched}
              hasNextPage={hasNextPage}
              isFetching={isFetching}
              loadingMore={loadingMore}
              onFetchNextPage={fetchNextPage}
              focusRequest={focusRequest}
              highlightedKey={highlightedKey}
            />
            <MobileProjectorTimeline
              today={today}
              results={filteredResults}
              accentColor={accentColor}
              isSignedIn={!!user}
              watchedMap={watchedMap}
              togglingIds={togglingIds}
              onToggleWatched={handleToggleWatched}
              hasNextPage={hasNextPage}
              loadingMore={loadingMore}
              onFetchNextPage={fetchNextPage}
              focusRequest={focusRequest}
              highlightedKey={highlightedKey}
            />
          </>
        ) : (
          <FranchiseCardsGrid
            today={today}
            results={filteredResults}
            accentColor={accentColor}
            isSignedIn={!!user}
            watchedMap={watchedMap}
            togglingIds={togglingIds}
            onToggleWatched={handleToggleWatched}
            hasNextPage={hasNextPage}
            loadingMore={loadingMore}
            onFetchNextPage={fetchNextPage}
            sagaIndexMap={sagaIndexMap}
            focusRequest={focusRequest}
            highlightedKey={highlightedKey}
          />
        )}
      </div>
    </div>
  );
}
