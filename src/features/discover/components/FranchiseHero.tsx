"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Check, Play } from "lucide-react";
import { FranchiseDef } from "../data/franchises";
import { CollectionMeta, withAlpha } from "../utils/franchiseTimeline";
import { buildFranchiseUrl } from "../utils/universeMatcher";

export interface NextUpSummary {
  key: string;
  index: number;
  title: string;
  year: string;
  posterPath: string | null;
}

interface FranchiseHeroProps {
  type: string;
  franchiseName: string;
  heroMeta: CollectionMeta;
  accentColor: string;
  totalCount: number;
  releasedCount: number;
  upcomingCount: number;
  hasMore: boolean;
  countNoun: string;
  yearSpan: string | null;
  isSignedIn: boolean;
  watchedCount: number;
  nextUpItem: NextUpSummary | null;
  onJumpToNextUp?: (key: string) => void;
  parentUniverse?: FranchiseDef | null;
}

export function FranchiseHero({
  type,
  franchiseName,
  heroMeta,
  accentColor,
  totalCount,
  releasedCount,
  upcomingCount,
  hasMore,
  countNoun,
  yearSpan,
  isSignedIn,
  watchedCount,
  nextUpItem,
  onJumpToNextUp,
  parentUniverse,
}: FranchiseHeroProps) {
  const [isOverviewExpanded, setIsOverviewExpanded] = useState(false);

  const overview = heroMeta.overview?.trim() || "";
  const isLongOverview = overview.length > 180;
  const progressPercent =
    releasedCount > 0 ? Math.min(100, Math.round((watchedCount / releasedCount) * 100)) : 0;

  return (
    <div className="relative min-h-[390px] sm:min-h-[440px] md:min-h-[490px] w-full flex items-end overflow-hidden">
      {heroMeta.backdropPath ? (
        <img
          src={`https://image.tmdb.org/t/p/original${heroMeta.backdropPath}`}
          alt={franchiseName}
          className="absolute inset-0 w-full h-full object-cover object-top sm:object-center"
        />
      ) : (
        <div className="absolute inset-0 w-full h-full bg-zinc-900" />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/70 to-black/25" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-[#050505]/45 to-transparent opacity-85" />

      <div className="relative z-10 w-full px-4 sm:px-8 md:px-16 pt-28 pb-6 sm:pt-24 sm:pb-8 md:pb-10 max-w-[2000px] mx-auto">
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

          {overview && (
            <div className="mt-0.5 max-w-3xl">
              <p
                className={`text-xs sm:text-sm md:text-base text-zinc-300/90 leading-relaxed drop-shadow-md ${
                  isOverviewExpanded ? "" : "line-clamp-3"
                }`}
              >
                {overview}
              </p>
              {isLongOverview && (
                <button
                  type="button"
                  onClick={() => setIsOverviewExpanded((prev) => !prev)}
                  className="mt-1 text-[11px] sm:text-xs font-semibold hover:underline cursor-pointer transition-opacity opacity-90 hover:opacity-100"
                  style={{ color: accentColor }}
                >
                  {isOverviewExpanded ? "Show less" : "Read more"}
                </button>
              )}
            </div>
          )}

          {/* Core Stats Row */}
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

            {upcomingCount > 0 && (
              <>
                <span className="text-zinc-600" aria-hidden="true">
                  •
                </span>
                <span className="font-semibold text-zinc-400 whitespace-nowrap">
                  {upcomingCount} Upcoming
                </span>
              </>
            )}

            {isSignedIn && releasedCount > 0 && (
              <>
                <span className="text-zinc-600" aria-hidden="true">
                  •
                </span>
                <span
                  className="font-bold tabular-nums whitespace-nowrap inline-flex items-center gap-1.5 transition-colors duration-500"
                  style={{ color: accentColor }}
                >
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  {watchedCount}/{releasedCount} Watched
                </span>
              </>
            )}
          </div>

          {parentUniverse && (
            <div className="mt-1">
              <Link
                href={buildFranchiseUrl(parentUniverse)}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-zinc-400 hover:text-white transition-colors duration-200 group w-fit"
              >
                <span>Part of</span>
                <span
                  className="font-bold underline underline-offset-4 decoration-white/25 group-hover:decoration-current transition-colors"
                  style={{ color: accentColor }}
                >
                  {parentUniverse.name}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            </div>
          )}

          {/* Integrated Progress + Next Up Mini-Card */}
          {isSignedIn && releasedCount > 0 && (
            <div className="mt-2.5 max-w-md">
              {nextUpItem && onJumpToNextUp ? (
                <button
                  type="button"
                  onClick={() => onJumpToNextUp(nextUpItem.key)}
                  className="group relative w-full overflow-hidden flex items-center gap-3 p-2 pr-3 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-950/75 hover:bg-zinc-900/90 backdrop-blur-md border transition-all duration-200 active:scale-[0.99] cursor-pointer text-left"
                  style={{
                    borderColor: withAlpha(accentColor, 0.28),
                    boxShadow: `0 8px 28px rgba(0,0,0,0.45)`,
                  }}
                >
                  {/* Mini 2:3 Poster Thumbnail */}
                  <div className="relative w-8 h-12 sm:w-9 sm:h-[54px] rounded-md overflow-hidden bg-zinc-900 border border-white/10 shrink-0">
                    {nextUpItem.posterPath ? (
                      <img
                        src={`https://image.tmdb.org/t/p/w154${nextUpItem.posterPath}`}
                        alt={nextUpItem.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-500">
                        <Play className="w-3.5 h-3.5 fill-current" />
                      </div>
                    )}
                  </div>

                  {/* Next Up Metadata & Title */}
                  <div className="flex-1 min-w-0 pb-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.16em] truncate"
                        style={{ color: accentColor }}
                      >
                        Next Up · #{nextUpItem.index}
                        {nextUpItem.year ? ` · ${nextUpItem.year}` : ""}
                      </span>
                      <span className="text-[10px] font-bold tabular-nums text-zinc-400 shrink-0">
                        {progressPercent}%
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm font-bold text-zinc-100 group-hover:text-white leading-snug line-clamp-2 mt-0.5 transition-colors">
                      {nextUpItem.title}
                    </p>
                  </div>

                  {/* Jump Affordance */}
                  <ArrowRight
                    className="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-all shrink-0"
                    style={{ color: withAlpha(accentColor, 0.85) }}
                  />

                  {/* Bottom Integrated Progress Strip */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-white/10">
                    <div
                      className="h-full transition-all duration-500"
                      style={{
                        width: `${progressPercent}%`,
                        backgroundColor: accentColor,
                        boxShadow: `0 0 8px ${withAlpha(accentColor, 0.75)}`,
                      }}
                    />
                  </div>
                </button>
              ) : (
                <div className="flex items-center gap-2.5 max-w-xs sm:max-w-sm">
                  <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden backdrop-blur-xs">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${progressPercent}%`,
                        backgroundColor: accentColor,
                        boxShadow: `0 0 10px ${withAlpha(accentColor, 0.7)}`,
                      }}
                    />
                  </div>
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider shrink-0"
                    style={{ color: accentColor }}
                  >
                    Completed
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
