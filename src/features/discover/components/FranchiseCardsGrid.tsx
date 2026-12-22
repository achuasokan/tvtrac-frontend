"use client";

import Link from "next/link";
import { Calendar, Star } from "lucide-react";
import { FranchiseTimelineItem, itemKey, withAlpha } from "../utils/franchiseTimeline";
import { WatchedBadgeButton } from "./WatchedBadgeButton";

interface FranchiseCardsGridProps {
  results: FranchiseTimelineItem[];
  accentColor: string;
  isSignedIn: boolean;
  watchedMap: Record<string, boolean>;
  togglingIds: Set<string>;
  onToggleWatched: (e: React.MouseEvent, item: FranchiseTimelineItem) => void;
  hasNextPage?: boolean;
  loadingMore: boolean;
  onFetchNextPage: () => void;
}

export function FranchiseCardsGrid({
  results,
  accentColor,
  isSignedIn,
  watchedMap,
  togglingIds,
  onToggleWatched,
  hasNextPage,
  loadingMore,
  onFetchNextPage,
}: FranchiseCardsGridProps) {
  return (
    <div>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3 sm:gap-4 md:gap-6">
        {results.map((item, index) => {
          const key = itemKey(item);
          const isWatched = !!watchedMap[key];
          const isToggling = togglingIds.has(key);
          const year = (item.release_date || item.first_air_date || "").slice(0, 4);
          const title = item.title || item.name || "Untitled";

          return (
            <Link href={`/title/${item.media_type}/${item.id}`} key={key} className="group relative flex flex-col gap-2">
              <div
                className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-black border-[1.5px] flex items-center justify-center font-black text-[10px] z-10 shadow-lg transition-colors duration-500"
                style={{
                  borderColor: accentColor,
                  color: accentColor,
                  boxShadow: `0 0 10px ${withAlpha(accentColor, isWatched ? 0.55 : 0.25)}`,
                }}
              >
                {index + 1}
              </div>

              <div
                className={`relative aspect-[2/3] rounded-xl overflow-hidden bg-zinc-900 border transition-all shadow-lg group-hover:shadow-xl ${
                  isWatched ? "" : "border-white/5 group-hover:border-white/20"
                }`}
                style={
                  isWatched
                    ? {
                        borderColor: withAlpha(accentColor, 0.55),
                        boxShadow: `0 0 24px ${withAlpha(accentColor, 0.22)}`,
                      }
                    : undefined
                }
              >
                {item.poster_path ? (
                  <img
                    src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                    alt={title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-zinc-600 gap-2 p-4 text-center">
                    <span className="font-bold text-sm">{title}</span>
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                {isSignedIn && (
                  <div className="absolute top-2 right-2 z-10">
                    <WatchedBadgeButton
                      isWatched={isWatched}
                      isToggling={isToggling}
                      accentColor={accentColor}
                      onClick={(e) => onToggleWatched(e, item)}
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-col px-1">
                <h3
                  className="font-bold text-sm sm:text-base transition-colors truncate text-zinc-100 group-hover:text-white"
                  style={isWatched ? { color: withAlpha(accentColor, 0.95) } : undefined}
                >
                  {title}
                </h3>
                <div className="flex items-center justify-between mt-1">
                  <div className="flex items-center gap-1.5 text-zinc-500">
                    <Calendar className="w-3 h-3" />
                    <span className="text-[10px] font-semibold">{year || "TBA"}</span>
                  </div>
                  {item.vote_average && item.vote_average > 0 ? (
                    <div
                      className="flex items-center gap-1 transition-colors duration-500"
                      style={{ color: accentColor }}
                    >
                      <Star className="w-3 h-3 fill-current" />
                      <span className="text-[10px] font-bold">{item.vote_average.toFixed(1)}</span>
                    </div>
                  ) : null}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {hasNextPage && (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={onFetchNextPage}
            disabled={loadingMore}
            className="px-6 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-sm font-bold text-white transition-all cursor-pointer disabled:opacity-50"
          >
            {loadingMore ? "Loading..." : "Load More"}
          </button>
        </div>
      )}
    </div>
  );
}
