"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, GitCommitHorizontal, LayoutGrid } from "lucide-react";
import { useFranchiseTimeline } from "@/features/discover/hooks/useFranchiseTimeline";
import { FranchiseViewMode, withAlpha } from "@/features/discover/utils/franchiseTimeline";
import { FranchiseHero } from "@/features/discover/components/FranchiseHero";
import { DesktopProjectorTimeline } from "@/features/discover/components/DesktopProjectorTimeline";
import { MobileProjectorTimeline } from "@/features/discover/components/MobileProjectorTimeline";
import { FranchiseCardsGrid } from "@/features/discover/components/FranchiseCardsGrid";

export default function FranchiseTimelinePage() {
  const router = useRouter();
  const params = useParams();
  const type = params.type as string;
  const entityId = params.id as string;
  const franchiseName = decodeURIComponent(params.name as string);

  const [viewMode, setViewMode] = useState<FranchiseViewMode>("timeline");
  const [isScrolled, setIsScrolled] = useState(false);

  const {
    user,
    results,
    heroMeta,
    yearSpan,
    countNoun,
    accentColor,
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

  // Restore view mode (?view=cards) from URL before paint
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const paramView = new URLSearchParams(window.location.search).get("view");
    if (paramView === "cards") {
      setViewMode("cards");
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 100);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleViewModeChange = (nextMode: FranchiseViewMode) => {
    if (nextMode === viewMode) return;
    setViewMode(nextMode);
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      if (nextMode === "cards") {
        searchParams.set("view", "cards");
      } else {
        searchParams.delete("view");
      }
      const qs = searchParams.toString() ? `?${searchParams.toString()}` : "";
      window.history.replaceState(null, "", `${window.location.pathname}${qs}`);
    }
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
        hasMore={!!hasNextPage}
        countNoun={countNoun}
        yearSpan={yearSpan}
        isSignedIn={!!user}
        watchedCount={watchedCount}
      />

      {/* Section Header + Timeline / Cards Toggle */}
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
            <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight truncate">
              Timeline Order
            </h2>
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

        {viewMode === "timeline" ? (
          <>
            <DesktopProjectorTimeline
              scrollCacheKey={`${type}:${entityId}`}
              results={results}
              accentColor={accentColor}
              isSignedIn={!!user}
              watchedMap={watchedMap}
              togglingIds={togglingIds}
              onToggleWatched={handleToggleWatched}
              hasNextPage={hasNextPage}
              isFetching={isFetching}
              loadingMore={loadingMore}
              onFetchNextPage={fetchNextPage}
            />
            <MobileProjectorTimeline
              results={results}
              accentColor={accentColor}
              isSignedIn={!!user}
              watchedMap={watchedMap}
              togglingIds={togglingIds}
              onToggleWatched={handleToggleWatched}
              hasNextPage={hasNextPage}
              loadingMore={loadingMore}
              onFetchNextPage={fetchNextPage}
            />
          </>
        ) : (
          <FranchiseCardsGrid
            results={results}
            accentColor={accentColor}
            isSignedIn={!!user}
            watchedMap={watchedMap}
            togglingIds={togglingIds}
            onToggleWatched={handleToggleWatched}
            hasNextPage={hasNextPage}
            loadingMore={loadingMore}
            onFetchNextPage={fetchNextPage}
          />
        )}
      </div>
    </div>
  );
}
