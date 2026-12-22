"use client";

import { Calendar, Check } from "lucide-react";
import { CollectionMeta } from "../utils/franchiseTimeline";

interface FranchiseHeroProps {
  type: string;
  franchiseName: string;
  heroMeta: CollectionMeta;
  accentColor: string;
  totalCount: number;
  hasMore: boolean;
  countNoun: string;
  yearSpan: string | null;
  isSignedIn: boolean;
  watchedCount: number;
}

export function FranchiseHero({
  type,
  franchiseName,
  heroMeta,
  accentColor,
  totalCount,
  hasMore,
  countNoun,
  yearSpan,
  isSignedIn,
  watchedCount,
}: FranchiseHeroProps) {
  return (
    <div className="relative min-h-[300px] sm:min-h-[420px] md:min-h-[480px] w-full flex items-end overflow-hidden">
      {heroMeta.backdropPath ? (
        <img
          src={`https://image.tmdb.org/t/p/original${heroMeta.backdropPath}`}
          alt={franchiseName}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 w-full h-full bg-zinc-900" />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/70 to-black/25" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-[#050505]/45 to-transparent opacity-85" />

      <div className="relative z-10 w-full px-4 sm:px-8 md:px-16 pt-20 pb-5 sm:pt-24 sm:pb-8 md:pb-10 max-w-[2000px] mx-auto">
        <div className="flex flex-col gap-1.5 sm:gap-2.5 max-w-4xl">
          <span
            className="text-[10px] sm:text-xs font-bold tracking-[0.28em] uppercase drop-shadow-md transition-colors duration-700"
            style={{ color: accentColor }}
          >
            {type === "collection" ? "Collection" : "Franchise"}
          </span>

          <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tighter text-white drop-shadow-xl leading-tight">
            {franchiseName}
          </h1>

          {heroMeta.overview && (
            <p className="text-xs sm:text-sm md:text-base text-zinc-300/90 max-w-3xl leading-relaxed mt-0.5 drop-shadow-md line-clamp-3 sm:line-clamp-none">
              {heroMeta.overview}
            </p>
          )}

          <div className="mt-2 sm:mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm">
            <span className="font-bold text-zinc-200 uppercase tracking-wider whitespace-nowrap">
              {totalCount}
              {hasMore ? "+" : ""} {countNoun}
            </span>

            {yearSpan && (
              <>
                <span className="text-zinc-600" aria-hidden="true">
                  •
                </span>
                <span className="font-medium text-zinc-400 tabular-nums whitespace-nowrap inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  {yearSpan}
                </span>
              </>
            )}

            {isSignedIn && totalCount > 0 && (
              <>
                <span className="text-zinc-600" aria-hidden="true">
                  •
                </span>
                <span
                  className="font-bold tabular-nums whitespace-nowrap inline-flex items-center gap-1.5 transition-colors duration-500"
                  style={{ color: accentColor }}
                >
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  {watchedCount}/{totalCount} Watched
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
