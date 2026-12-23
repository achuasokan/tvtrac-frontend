"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check } from "lucide-react";
import { FranchiseDef } from "@/features/discover/data/franchises";
import { fetchFranchiseMeta, franchiseMetaQueryKey } from "@/features/discover/utils/franchiseMeta";
import {
  fetchFranchiseReleasedItems,
  fetchFranchiseWatchedCount,
} from "@/features/discover/utils/franchiseProgress";
import { withAlpha } from "@/features/discover/utils/franchiseTimeline";
import {
  buildFranchiseUrl,
  findCuratedFranchiseForTitle,
  isSameSeriesName,
} from "@/features/discover/utils/universeMatcher";

interface FranchiseTimelineLinkCardProps {
  id: string;
  mediaType: string;
  details: any;
  dominantColor: string | null;
  userId?: string | null;
  isWatched: boolean;
}

interface TimelineStripEntryProps {
  target: Pick<FranchiseDef, "type" | "id" | "name">;
  eyebrow: string;
  titlePrefix?: string;
  fallbackBackdropUrl: string | null;
  accent: string;
  currentId: string;
  currentMediaType: string;
  userId?: string | null;
  isWatched: boolean;
  showRightAction?: boolean;
}

function TimelineStripEntry({
  target,
  eyebrow,
  titlePrefix = "",
  fallbackBackdropUrl,
  accent,
  currentId,
  currentMediaType,
  userId,
  isWatched,
  showRightAction = false,
}: TimelineStripEntryProps) {
  const { data: meta } = useQuery({
    queryKey: franchiseMetaQueryKey(target as FranchiseDef),
    queryFn: () => fetchFranchiseMeta(target as FranchiseDef),
    staleTime: 1000 * 60 * 60 * 6,
  });

  const { data: releasedItems = [] } = useQuery({
    queryKey: ["franchise-released-items-v2", target.type, String(target.id), target.name],
    queryFn: () => fetchFranchiseReleasedItems(target),
    staleTime: 1000 * 60 * 60 * 6,
  });

  const { data: watchedCount } = useQuery({
    queryKey: [
      "franchise-card-progress",
      target.type,
      String(target.id),
      releasedItems.length,
      userId || "anon",
      isWatched,
    ],
    queryFn: () => fetchFranchiseWatchedCount(releasedItems),
    enabled: Boolean(userId && releasedItems.length > 0),
    staleTime: 1000 * 60 * 5,
  });

  const totalReleased = releasedItems.length;
  const positionIndex =
    releasedItems.findIndex(
      (item) => String(item.id) === String(currentId) && item.media_type === currentMediaType
    ) + 1;

  const hasProgress = Boolean(userId && totalReleased > 0 && typeof watchedCount === "number");
  const safeWatched = hasProgress ? Math.min(watchedCount!, totalReleased) : 0;
  const progressPercent =
    totalReleased > 0 ? Math.min(100, Math.round((safeWatched / totalReleased) * 100)) : 0;
  const isComplete = hasProgress && safeWatched >= totalReleased && totalReleased > 0;

  const resolvedBg = meta?.backdrop || fallbackBackdropUrl || meta?.poster;

  return (
    <Link
      href={buildFranchiseUrl(target)}
      className="group relative overflow-hidden rounded-xl px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col justify-center min-w-0 text-left transition-all duration-300"
    >
      {resolvedBg && (
        <img
          src={resolvedBg}
          alt={target.name}
          className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-60 group-hover:scale-105 transition-all duration-500"
          loading="lazy"
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A0A0C]/95 via-[#0A0A0C]/70 to-[#0A0A0C]/25" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/80 via-transparent to-[#0A0A0C]/35" />

      <div className="relative z-10 flex flex-col justify-center min-w-0">
        <div className="flex items-center gap-1.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.18em]">
          <span style={{ color: accent }}>{eyebrow}</span>
          {positionIndex > 0 && totalReleased > 0 && (
            <>
              <span className="text-zinc-500" aria-hidden="true">
                •
              </span>
              <span className="text-zinc-300 tabular-nums">
                #{positionIndex} of {totalReleased}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 mt-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="text-base sm:text-lg font-extrabold text-zinc-100 group-hover:text-white tracking-tight truncate transition-colors drop-shadow">
              {titlePrefix}
              {target.name}
            </h3>
            {!showRightAction && (
              <ArrowRight
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                style={{ color: accent }}
              />
            )}
          </div>

          {showRightAction && (
            <span
              className="hidden sm:inline-flex items-center gap-1 text-xs font-bold shrink-0 opacity-90 group-hover:opacity-100 transition-opacity"
              style={{ color: accent }}
            >
              <span>View Timeline</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          )}
        </div>

        {hasProgress && (
          <div className="mt-2.5 flex items-center gap-2.5 max-w-[260px]">
            <div className="flex-1 h-[3px] rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${progressPercent}%`,
                  backgroundColor: isComplete ? "#22c55e" : accent,
                  boxShadow: `0 0 8px ${withAlpha(isComplete ? "#22c55e" : accent, 0.55)}`,
                }}
              />
            </div>

            <span
              className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold tabular-nums shrink-0 drop-shadow"
              style={{ color: isComplete ? "#4ade80" : "#e4e4e7" }}
            >
              {isComplete && <Check className="w-3 h-3 shrink-0" />}
              <span>
                {safeWatched}/{totalReleased} Watched
              </span>
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}

/**
 * Displays Franchise and Series Timeline links inside the Title About tab
 * using widescreen scene artwork as full background with live watched progress.
 */
export function FranchiseTimelineLinkCard({
  id,
  mediaType,
  details,
  dominantColor,
  userId,
  isWatched,
}: FranchiseTimelineLinkCardProps) {
  const curatedMatch = findCuratedFranchiseForTitle(details, mediaType);

  const fallbackCollection: Pick<FranchiseDef, "type" | "id" | "name"> | null =
    !curatedMatch && details?.belongs_to_collection?.id
      ? {
          type: "collection",
          id: details.belongs_to_collection.id,
          name: details.belongs_to_collection.name || "Collection",
        }
      : null;

  const target = curatedMatch || fallbackCollection;
  if (!target) return null;

  const accent = dominantColor || "#2dd4bf";

  const subCollection: Pick<FranchiseDef, "type" | "id" | "name"> | null =
    curatedMatch &&
    details?.belongs_to_collection?.id &&
    String(details.belongs_to_collection.id) !== String(curatedMatch.id) &&
    !isSameSeriesName(details.belongs_to_collection.name || "", curatedMatch.name)
      ? {
          type: "collection",
          id: details.belongs_to_collection.id,
          name: details.belongs_to_collection.name || "Collection",
        }
      : null;

  const collectionBackdropUrl = details?.belongs_to_collection?.backdrop_path
    ? `https://image.tmdb.org/t/p/w780${details.belongs_to_collection.backdrop_path}`
    : details?.backdrop_path
      ? `https://image.tmdb.org/t/p/w780${details.backdrop_path}`
      : null;

  const titleBackdropUrl = details?.backdrop_path
    ? `https://image.tmdb.org/t/p/w780${details.backdrop_path}`
    : collectionBackdropUrl;

  return (
    <div className="w-full max-w-3xl mx-auto mt-6 pt-5 border-t border-zinc-800/80">
      <div
        className={
          subCollection
            ? "grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-stretch"
            : "w-full"
        }
      >
        <TimelineStripEntry
          target={target}
          eyebrow={curatedMatch ? "Curated Timeline" : "Series Timeline"}
          titlePrefix={subCollection ? "" : "Part of "}
          fallbackBackdropUrl={titleBackdropUrl}
          accent={accent}
          currentId={id}
          currentMediaType={mediaType}
          userId={userId}
          isWatched={isWatched}
          showRightAction={!subCollection}
        />

        {subCollection && (
          <TimelineStripEntry
            target={subCollection}
            eyebrow="Series Collection"
            fallbackBackdropUrl={collectionBackdropUrl}
            accent={accent}
            currentId={id}
            currentMediaType={mediaType}
            userId={userId}
            isWatched={isWatched}
          />
        )}
      </div>
    </div>
  );
}
