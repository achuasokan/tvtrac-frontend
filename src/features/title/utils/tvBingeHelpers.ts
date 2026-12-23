import { WatchedEpisodeRef } from "../hooks/useTitleDetailsPage";

export interface NextEpisodeTarget {
  season: number;
  episode: number;
}

export interface TvBingeSummary {
  totalAiredEpisodes: number;
  watchedAiredCount: number;
  remainingEpisodes: number;
  nextEpisode: NextEpisodeTarget | null;
  hasUpcomingEpisode: boolean;
}

export function getTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Computes aired-episode bounds, remaining episode count, and the user's chronological Next-Up
 * episode target without requiring every season accordion to be expanded.
 * Supports both per-season numbering (S02E01) and continuous/absolute anime numbering (One Piece S02E62, S22E1178).
 */
export function computeTvBingeSummary(
  details: any,
  watchedEpisodes: WatchedEpisodeRef[]
): TvBingeSummary {
  const today = getTodayIso();
  const regularSeasons = (details?.seasons || [])
    .filter((s: any) => s.season_number > 0 && (s.episode_count || 0) > 0)
    .sort((a: any, b: any) => a.season_number - b.season_number);

  if (regularSeasons.length === 0) {
    return {
      totalAiredEpisodes: 0,
      watchedAiredCount: 0,
      remainingEpisodes: 0,
      nextEpisode: null,
      hasUpcomingEpisode: Boolean(details?.next_episode_to_air),
    };
  }

  const lastAired = details?.last_episode_to_air;
  const hasValidLastAired = Boolean(
    lastAired &&
      lastAired.season_number > 0 &&
      lastAired.episode_number > 0 &&
      (!lastAired.air_date || lastAired.air_date <= today)
  );

  const regularWatched = watchedEpisodes.filter((w) => w.season > 0);

  // Detect continuous/absolute numbering (e.g. One Piece where Season 2 starts at Ep 62 and Season 22 reaches Ep 1180)
  const isContinuousNumbering =
    (hasValidLastAired &&
      (() => {
        const s = regularSeasons.find(
          (x: any) => x.season_number === lastAired.season_number
        );
        return Boolean(s && lastAired.episode_number > (s.episode_count || 0));
      })()) ||
    regularWatched.some((w) => {
      const s = regularSeasons.find((x: any) => x.season_number === w.season);
      return Boolean(s && w.episode > (s.episode_count || 0));
    });

  // Build ordered list of aired (season, episode) coordinates
  const airedList: NextEpisodeTarget[] = [];
  let runningEpisodeNumber = 1;

  for (const season of regularSeasons) {
    const sNum = season.season_number as number;
    const epCount = season.episode_count as number;
    const startEp = isContinuousNumbering ? runningEpisodeNumber : 1;
    const naturalEndEp = startEp + epCount - 1;

    let endEp = naturalEndEp;
    if (hasValidLastAired) {
      if (sNum > lastAired.season_number) {
        endEp = startEp - 1;
      } else if (sNum === lastAired.season_number) {
        endEp = Math.min(naturalEndEp, lastAired.episode_number);
      }
    } else if (season.air_date && season.air_date > today) {
      endEp = startEp - 1;
    }

    for (let e = startEp; e <= endEp; e++) {
      airedList.push({ season: sNum, episode: e });
    }

    runningEpisodeNumber += epCount;
  }

  const watchedSet = new Set(
    regularWatched.map((w) => `${w.season}-${w.episode}`)
  );

  const watchedAiredCount = airedList.filter((ep) =>
    watchedSet.has(`${ep.season}-${ep.episode}`)
  ).length;
  const totalAiredEpisodes = airedList.length;
  const remainingEpisodes = Math.max(0, totalAiredEpisodes - watchedAiredCount);

  if (remainingEpisodes === 0 || airedList.length === 0) {
    return {
      totalAiredEpisodes,
      watchedAiredCount,
      remainingEpisodes: 0,
      nextEpisode: null,
      hasUpcomingEpisode: Boolean(
        details?.next_episode_to_air &&
          (!details.next_episode_to_air.air_date || details.next_episode_to_air.air_date > today)
      ),
    };
  }

  // Prefer the first unwatched aired episode after the highest watched episode
  let startIndex = 0;
  if (regularWatched.length > 0) {
    const latest = regularWatched.reduce((best, curr) => {
      const bestScore = best.season * 10000 + best.episode;
      const currScore = curr.season * 10000 + curr.episode;
      return currScore > bestScore ? curr : best;
    });
    const latestPos = airedList.findIndex(
      (ep) => ep.season === latest.season && ep.episode === latest.episode
    );
    if (latestPos >= 0) {
      startIndex = latestPos + 1;
    }
  }

  const nextAfterLatest = airedList
    .slice(startIndex)
    .find((ep) => !watchedSet.has(`${ep.season}-${ep.episode}`));

  const fallbackFirstUnwatched = airedList.find(
    (ep) => !watchedSet.has(`${ep.season}-${ep.episode}`)
  );

  return {
    totalAiredEpisodes,
    watchedAiredCount,
    remainingEpisodes,
    nextEpisode: nextAfterLatest || fallbackFirstUnwatched || null,
    hasUpcomingEpisode: Boolean(details?.next_episode_to_air),
  };
}

export function formatEpisodeCode(season: number, episode: number): string {
  return `S${String(season).padStart(2, "0")}E${String(episode).padStart(2, "0")}`;
}

export function formatRemainingBingeTime(totalMinutes: number): string | null {
  if (!totalMinutes || totalMinutes <= 0) return null;
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours > 0 && mins > 0) return `~${hours}h ${mins}m left`;
  if (hours > 0) return `~${hours}h left`;
  return `~${mins}m left`;
}
