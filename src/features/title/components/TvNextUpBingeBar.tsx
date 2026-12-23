"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock } from "lucide-react";
import { api } from "@/lib/api";
import { withAlpha } from "@/features/discover/utils/franchiseTimeline";
import { WatchedEpisodeRef } from "../hooks/useTitleDetailsPage";
import {
  computeTvBingeSummary,
  formatEpisodeCode,
  formatRemainingBingeTime,
  getTodayIso,
} from "../utils/tvBingeHelpers";

interface TvNextUpBingeBarProps {
  tvId: string;
  details: any;
  watchedEpisodes: WatchedEpisodeRef[];
  setWatchedEpisodes: React.Dispatch<React.SetStateAction<WatchedEpisodeRef[]>>;
  user: any;
  dominantColor: string | null;
  className?: string;
}

/**
 * Displays a Next-Up Episode action bar and Remaining Binge Time calculator
 * so users can continue or mark episodes watched without manually expanding seasons.
 */
export function TvNextUpBingeBar({
  tvId,
  details,
  watchedEpisodes,
  setWatchedEpisodes,
  user,
  dominantColor,
  className = "mb-5",
}: TvNextUpBingeBarProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isToggling, setIsToggling] = useState(false);

  const summary = useMemo(
    () => computeTvBingeSummary(details, watchedEpisodes),
    [details, watchedEpisodes]
  );

  const nextEp = summary.nextEpisode;

  const { data: seasonEpisodes = [] } = useQuery({
    queryKey: ["season-episodes", tvId, nextEp?.season],
    queryFn: async () => {
      const res = await api.get(`/tmdb/tv/${tvId}/season/${nextEp!.season}`);
      return res.data.episodes || [];
    },
    enabled: Boolean(nextEp) && summary.watchedAiredCount > 0,
    staleTime: 1000 * 60 * 5,
  });

  // Resolve against real TMDB season episodes when loaded (protects against any episode numbering offset)
  const resolvedNextEp = useMemo(() => {
    if (!nextEp) return null;
    if (seasonEpisodes.length === 0) return nextEp;

    const today = getTodayIso();
    const watchedInSeason = new Set(
      watchedEpisodes
        .filter((w) => w.season === nextEp.season)
        .map((w) => w.episode)
    );

    const exactMatch = seasonEpisodes.find((ep: any) => ep.episode_number === nextEp.episode);
    if (exactMatch && !watchedInSeason.has(exactMatch.episode_number)) {
      return nextEp;
    }

    const firstUnwatchedAired = seasonEpisodes.find(
      (ep: any) =>
        !watchedInSeason.has(ep.episode_number) &&
        (!ep.air_date || ep.air_date <= today)
    );
    if (firstUnwatchedAired) {
      return { season: nextEp.season, episode: firstUnwatchedAired.episode_number as number };
    }
    return nextEp;
  }, [nextEp, seasonEpisodes, watchedEpisodes]);

  const nextEpDetails = useMemo(() => {
    if (!resolvedNextEp || seasonEpisodes.length === 0) return null;
    return seasonEpisodes.find((ep: any) => ep.episode_number === resolvedNextEp.episode) || null;
  }, [resolvedNextEp, seasonEpisodes]);

  if (!user || summary.totalAiredEpisodes === 0 || summary.watchedAiredCount === 0) return null;

  const accent = dominantColor || "#2dd4bf";

  // Derive average episode runtime from episode -> show defaults -> season average -> last_episode_to_air
  const seasonAvgRuntime = (() => {
    const runtimes = seasonEpisodes
      .map((ep: any) => Number(ep?.runtime) || 0)
      .filter((r: number) => r > 0);
    if (runtimes.length === 0) return 0;
    return Math.round(
      runtimes.reduce((acc: number, r: number) => acc + r, 0) / runtimes.length
    );
  })();

  const avgEpisodeRuntime =
    Number(nextEpDetails?.runtime) ||
    Number(details?.episode_run_time?.[0]) ||
    seasonAvgRuntime ||
    Number(details?.last_episode_to_air?.runtime) ||
    Number(details?.next_episode_to_air?.runtime) ||
    0;

  const remainingMinutes = summary.remainingEpisodes * avgEpisodeRuntime;
  const formattedRemaining = formatRemainingBingeTime(remainingMinutes);

  const handleMarkNextWatched = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!resolvedNextEp || isToggling) return;
    if (!user) return router.push("/login");

    const targetSeason = resolvedNextEp.season;
    const targetEpisode = resolvedNextEp.episode;
    const epRuntime = Number(nextEpDetails?.runtime) || avgEpisodeRuntime || 0;

    setWatchedEpisodes((prev) => {
      if (prev.some((w) => w.season === targetSeason && w.episode === targetEpisode)) {
        return prev;
      }
      return [...prev, { season: targetSeason, episode: targetEpisode }];
    });

    setIsToggling(true);
    try {
      const res = await api.post("/tracking/watched/episode/toggle", {
        tmdbId: tvId,
        season: targetSeason,
        episode: targetEpisode,
        runtime: epRuntime,
      });
      const updatedList: WatchedEpisodeRef[] = res.data.watchedEpisodes || [];
      setWatchedEpisodes(updatedList);

      // Update cached title-details synchronously so background refetches don't overwrite newer local state
      queryClient.setQueryData(["title-details", "tv", tvId], (oldData: any) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          watchedStatus: {
            ...oldData.watchedStatus,
            watchedEpisodes: updatedList,
          },
        };
      });

      queryClient.invalidateQueries({ queryKey: ["watched-status", "tv", tvId] });
      queryClient.invalidateQueries({ queryKey: ["episode-details"] });
      queryClient.invalidateQueries({ queryKey: ["episode-summary"] });
      queryClient.invalidateQueries({ queryKey: ["profile", "history"] });
      queryClient.invalidateQueries({ queryKey: ["profile", "stats"] });
      queryClient.invalidateQueries({ queryKey: ["watchlist"] });
      queryClient.invalidateQueries({ queryKey: ["franchise-card-progress"] });
    } catch (err) {
      console.error("Failed to mark next episode watched:", err);
      setWatchedEpisodes((prev) =>
        prev.filter((w) => !(w.season === targetSeason && w.episode === targetEpisode))
      );
    } finally {
      setIsToggling(false);
    }
  };

  // Caught up state: keep subtle inline notice only if a future episode is scheduled (Overall Progress 100% already shows completion)
  if (!resolvedNextEp) {
    const nextAir = details?.next_episode_to_air;
    if (!nextAir?.season_number || !nextAir?.episode_number) return null;

    return (
      <div className={`${className} py-2.5 px-2 border-y border-white/[0.07] flex items-center gap-2.5 text-left`}>
        <span
          className="w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: accent }}
        />
        <p className="text-xs text-zinc-300 truncate">
          All caught up ·{" "}
          <strong className="text-white font-semibold">
            {formatEpisodeCode(nextAir.season_number, nextAir.episode_number)}
          </strong>{" "}
          {nextAir.air_date ? `airs ${nextAir.air_date}` : "coming soon"}
        </p>
      </div>
    );
  }

  const code = formatEpisodeCode(resolvedNextEp.season, resolvedNextEp.episode);
  const isNextUnreleased = Boolean(
    nextEpDetails?.air_date && nextEpDetails.air_date > getTodayIso()
  );
  const bannerImagePath = nextEpDetails?.still_path || details?.backdrop_path;

  return (
    <div
      onClick={() =>
        router.push(`/title/tv/${tvId}/season/${resolvedNextEp.season}/episode/${resolvedNextEp.episode}`)
      }
      className={`group relative ${className} rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 text-left`}
    >
      {bannerImagePath && (
        <img
          src={`https://image.tmdb.org/t/p/w780${bannerImagePath}`}
          alt={nextEpDetails?.name || code}
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-40 group-hover:opacity-55 group-hover:scale-105 transition-all duration-500"
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/20" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25" />

      <div className="relative z-10 px-3.5 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] truncate">
            <span style={{ color: accent }}>Up Next · {code}</span>
            {nextEpDetails?.runtime > 0 && (
              <>
                <span className="text-zinc-500" aria-hidden="true">
                  •
                </span>
                <span className="text-zinc-300 tabular-nums">{nextEpDetails.runtime}m</span>
              </>
            )}
          </div>

          <h3 className="text-sm sm:text-base font-bold text-white tracking-tight truncate mt-0.5 drop-shadow-sm">
            {nextEpDetails?.name ||
              `Season ${resolvedNextEp.season}, Episode ${resolvedNextEp.episode}`}
          </h3>

          <div className="mt-1 flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-zinc-300 truncate">
            <Clock className="w-3 h-3 shrink-0" style={{ color: accent }} />
            <span className="truncate">
              {formattedRemaining
                ? `${formattedRemaining} · ${summary.remainingEpisodes} ${summary.remainingEpisodes === 1 ? "ep" : "eps"
                }`
                : `${summary.remainingEpisodes} ${summary.remainingEpisodes === 1 ? "ep" : "eps"
                } left`}
            </span>
          </div>
        </div>

        {isNextUnreleased ? (
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-zinc-200 shrink-0 whitespace-nowrap">
            Airs {nextEpDetails.air_date}
          </span>
        ) : (
          <button
            type="button"
            onClick={handleMarkNextWatched}
            disabled={isToggling}
            title="Mark episode as watched"
            aria-label={`Mark ${code} as watched`}
            className="inline-flex items-center justify-center gap-1.5 w-9 h-9 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-full text-xs font-bold tracking-wide text-white bg-black/50 hover:bg-black/75 border backdrop-blur-md transition-all duration-200 active:scale-95 disabled:opacity-60 cursor-pointer shrink-0 shadow-md"
            style={{
              borderColor: withAlpha(accent, 0.45),
            }}
          >
            {isToggling ? (
              <div
                className="w-3.5 h-3.5 border-2 border-white/30 border-t-current rounded-full animate-spin"
                style={{ color: accent }}
              />
            ) : (
              <Check className="w-4 h-4 sm:w-3.5 sm:h-3.5 stroke-[2.5]" style={{ color: accent }} />
            )}
            <span className="hidden sm:inline">{isToggling ? "Saving..." : "Mark Watched"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
