"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { WatchedEpisodeRef } from "../hooks/useTitleDetailsPage";

interface SeasonItemProps {
  tvId: string;
  season: any;
  watchedEpisodes: WatchedEpisodeRef[];
  setWatchedEpisodes: React.Dispatch<React.SetStateAction<WatchedEpisodeRef[]>>;
  ignorePrompt: boolean;
  setIgnorePrompt: React.Dispatch<React.SetStateAction<boolean>>;
  user: any;
  episodeRuntime?: number;
}

export function SeasonItem({
  tvId,
  season,
  watchedEpisodes,
  setWatchedEpisodes,
  ignorePrompt,
  setIgnorePrompt,
  user,
  episodeRuntime,
}: SeasonItemProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const storageKey = `tvtrac_expanded_season_${tvId}_${season.season_number}`;
  const [expanded, setExpanded] = useState(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem(storageKey) === "true";
    }
    return false;
  });

  const {
    data: episodesData,
    isLoading: loading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["season-episodes", tvId, season.season_number],
    queryFn: async () => {
      const res = await api.get(`/tmdb/tv/${tvId}/season/${season.season_number}`);
      return res.data.episodes || [];
    },
    enabled: expanded,
    staleTime: 1000 * 60 * 5,
  });

  const episodes = episodesData || [];
  const error = isError ? "Failed to load episodes. Please try again." : null;

  const [isTogglingSeason, setIsTogglingSeason] = useState(false);
  const [togglingEpisodes, setTogglingEpisodes] = useState<Record<number, boolean>>({});
  const [showPromptModal, setShowPromptModal] = useState(false);
  const [pendingToggleEp, setPendingToggleEp] = useState<number | null>(null);
  const [missingPreviousEps, setMissingPreviousEps] = useState<number[]>([]);

  const invalidateEpisodeQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["title-details", "tv", tvId] });
    queryClient.invalidateQueries({ queryKey: ["watched-status", "tv", tvId] });
    queryClient.invalidateQueries({ queryKey: ["episode-details"] });
    queryClient.invalidateQueries({ queryKey: ["episode-summary"] });
    queryClient.invalidateQueries({ queryKey: ["profile", "history"] });
    queryClient.invalidateQueries({ queryKey: ["profile", "stats"] });
    queryClient.invalidateQueries({ queryKey: ["watchlist"] });
    queryClient.invalidateQueries({ queryKey: ["franchise-card-progress"] });
  };

  const handleToggle = () => {
    const newState = !expanded;
    if (typeof window !== "undefined") {
      sessionStorage.setItem(storageKey, String(newState));
    }
    setExpanded(newState);
  };

  const handleRetry = (e: React.MouseEvent) => {
    e.stopPropagation();
    refetch();
  };

  const getEpisodeRuntimeForToggle = (episodeNumber: number) => {
    const epData = episodes.find((ep: any) => ep.episode_number === episodeNumber);
    return epData?.runtime || episodeRuntime || 0;
  };

  const proceedToggleEpisode = async (episodeNumber: number, isWatched: boolean) => {
    const seasonNum = season.season_number;

    setWatchedEpisodes((prev) =>
      isWatched
        ? prev.filter((ep) => !(ep.season === seasonNum && ep.episode === episodeNumber))
        : [...prev, { season: seasonNum, episode: episodeNumber }]
    );

    setTogglingEpisodes((prev) => ({ ...prev, [episodeNumber]: true }));
    try {
      const res = await api.post("/tracking/watched/episode/toggle", {
        tmdbId: tvId,
        season: seasonNum,
        episode: episodeNumber,
        runtime: getEpisodeRuntimeForToggle(episodeNumber),
      });
      setWatchedEpisodes(res.data.watchedEpisodes);
      invalidateEpisodeQueries();
    } catch (err) {
      console.error("Failed to toggle episode", err);
      setWatchedEpisodes((prev) =>
        isWatched
          ? [...prev, { season: seasonNum, episode: episodeNumber }]
          : prev.filter((ep) => !(ep.season === seasonNum && ep.episode === episodeNumber))
      );
    } finally {
      setTogglingEpisodes((prev) => ({ ...prev, [episodeNumber]: false }));
    }
  };

  const handleToggleEpisode = async (e: React.MouseEvent, episodeNumber: number) => {
    e.stopPropagation();
    if (!user) return router.push("/login");

    const seasonNum = season.season_number;
    const isWatched = watchedEpisodes.some(
      (ep) => ep.season === seasonNum && ep.episode === episodeNumber
    );

    if (!isWatched && !ignorePrompt) {
      const missingEps = episodes
        .filter((ep: any) => ep.episode_number < episodeNumber)
        .map((ep: any) => ep.episode_number)
        .filter(
          (epNum: number) =>
            !watchedEpisodes.some((ep) => ep.season === seasonNum && ep.episode === epNum)
        );

      if (missingEps.length > 0) {
        setPendingToggleEp(episodeNumber);
        setMissingPreviousEps(missingEps);
        setShowPromptModal(true);
        return;
      }
    }

    await proceedToggleEpisode(episodeNumber, isWatched);
  };

  const handlePromptAction = async (action: "yes" | "no" | "never") => {
    if (!pendingToggleEp) return;
    const epNum = pendingToggleEp;
    const seasonNum = season.season_number;
    setShowPromptModal(false);
    setPendingToggleEp(null);

    if (action === "never") {
      setIgnorePrompt(true);
      try {
        await api.post("/tracking/settings/ignore-previous-prompt", { tmdbId: tvId });
      } catch (err) {
        console.error("Failed to save ignore prompt setting", err);
      }
      await proceedToggleEpisode(epNum, false);
    } else if (action === "no") {
      await proceedToggleEpisode(epNum, false);
    } else {
      const allToMark = [...missingPreviousEps, epNum];

      setWatchedEpisodes((prev) => {
        const newEps = [...prev];
        for (const ep of allToMark) {
          if (!newEps.some((e) => e.season === seasonNum && e.episode === ep)) {
            newEps.push({ season: seasonNum, episode: ep });
          }
        }
        return newEps;
      });

      setTogglingEpisodes((prev) => ({ ...prev, [epNum]: true }));
      try {
        const res = await api.post("/tracking/watched/season/toggle", {
          tmdbId: tvId,
          season: seasonNum,
          episodes: allToMark,
          runtime: getEpisodeRuntimeForToggle(epNum),
        });
        setWatchedEpisodes(res.data.watchedEpisodes);
        invalidateEpisodeQueries();
      } catch (err) {
        console.error("Failed to bulk mark episodes", err);
      } finally {
        setTogglingEpisodes((prev) => ({ ...prev, [epNum]: false }));
      }
    }
  };

  const handleMarkSeasonWatched = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return router.push("/login");

    setIsTogglingSeason(true);
    const seasonNum = season.season_number;

    let currentEpisodes = episodes;
    if (currentEpisodes.length === 0) {
      try {
        const res = await api.get(`/tmdb/tv/${tvId}/season/${seasonNum}`);
        currentEpisodes = res.data.episodes || [];
      } catch (err) {
        console.error("Failed to fetch episodes to mark season", err);
        setIsTogglingSeason(false);
        return;
      }
    }

    const now = new Date();
    const releasedEpisodes = currentEpisodes.filter(
      (ep: any) => ep.air_date && new Date(ep.air_date) <= now
    );
    const epsNumbers = releasedEpisodes.map((ep: any) => ep.episode_number);

    const seasonEps = watchedEpisodes.filter((ep) => ep.season === seasonNum);
    const isFullyWatched =
      seasonEps.length >= releasedEpisodes.length && releasedEpisodes.length > 0;

    setWatchedEpisodes((prev) => {
      if (isFullyWatched) {
        return prev.filter((ep) => ep.season !== seasonNum);
      }
      const newEps = [...prev];
      for (const epNum of epsNumbers) {
        if (!newEps.some((ep) => ep.season === seasonNum && ep.episode === epNum)) {
          newEps.push({ season: seasonNum, episode: epNum });
        }
      }
      return newEps;
    });

    try {
      const res = await api.post("/tracking/watched/season/toggle", {
        tmdbId: tvId,
        season: seasonNum,
        episodes: epsNumbers,
        runtime: episodeRuntime || 0,
      });
      setWatchedEpisodes(res.data.watchedEpisodes);
      invalidateEpisodeQueries();
    } catch (err) {
      console.error("Failed to mark season watched", err);
    } finally {
      setIsTogglingSeason(false);
    }
  };

  const rawSeasonCount = watchedEpisodes.filter((e) => e.season === season.season_number).length;
  const seasonWatchedCount =
    season.episode_count > 0 ? Math.min(rawSeasonCount, season.episode_count) : rawSeasonCount;
  const isSeasonComplete = season.episode_count > 0 && seasonWatchedCount === season.episode_count;
  const isSeasonWatched = season.episode_count > 0 && rawSeasonCount >= season.episode_count;
  const progressPercentage =
    season.episode_count > 0
      ? Math.min(Math.round((seasonWatchedCount / season.episode_count) * 100), 100)
      : 0;

  return (
    <div className="mb-2 rounded-2xl overflow-hidden transition-all duration-200">
      <div
        className="flex items-center p-2.5 sm:p-3 cursor-pointer hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors relative rounded-2xl"
        onClick={handleToggle}
      >
        {season.poster_path ? (
          <img
            src={`https://image.tmdb.org/t/p/w200${season.poster_path}`}
            alt={season.name}
            className="w-10 h-14 sm:w-12 sm:h-16 object-cover rounded-xl mr-3 sm:mr-4 shadow-md shrink-0"
          />
        ) : (
          <div className="w-10 h-14 sm:w-12 sm:h-16 bg-zinc-800/60 rounded-xl mr-3 sm:mr-4 shadow-md shrink-0" />
        )}
        <div className="flex-1 text-left pr-2 sm:pr-4 min-w-0">
          <h3 className="text-sm sm:text-base md:text-lg font-bold text-white truncate">
            {season.name}
          </h3>
          <p className="text-zinc-400 text-xs sm:text-sm truncate">
            {user ? (
              <span className={isSeasonComplete ? "text-green-400 font-medium" : "text-white font-medium"}>
                {seasonWatchedCount} / {season.episode_count}
              </span>
            ) : (
              season.episode_count
            )}{" "}
            Episodes • {season.air_date ? season.air_date.split("-")[0] : "TBA"}
          </p>
        </div>

        <button
          onClick={handleMarkSeasonWatched}
          disabled={isTogglingSeason}
          title={isSeasonWatched ? "Unmark season as watched" : "Mark entire season as watched"}
          className={`cursor-pointer mr-2 sm:mr-3 w-8 h-8 sm:w-8 sm:h-8 shrink-0 flex items-center justify-center rounded-full transition-all active:scale-90 z-10 group border ${
            isSeasonWatched
              ? "bg-green-500 text-white border-green-500 hover:bg-green-600"
              : "bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-white"
          }`}
        >
          {isTogglingSeason ? (
            <div className="w-4 h-4 border border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          )}
        </button>

        <div className="text-zinc-500 flex-shrink-0">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`h-5 w-5 sm:h-6 sm:w-6 transform transition-transform ${expanded ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>

        {user && season.episode_count > 0 && seasonWatchedCount > 0 && (
          <div className="absolute bottom-0 left-3 right-3 h-[2px] bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full transition-all duration-700 ease-out bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)] rounded-full"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        )}
      </div>

      {expanded && (
        <div className="pt-1.5 pb-3 px-0.5 sm:px-2 flex flex-col gap-1">
          {loading ? (
            <div className="flex justify-center p-4">
              <div className="h-6 w-6 rounded-full border-2 border-zinc-700 border-t-white animate-spin" />
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {episodes.map((ep: any) => {
                const isEpWatched = watchedEpisodes.some(
                  (e) => e.season === season.season_number && e.episode === ep.episode_number
                );
                const isToggling = togglingEpisodes[ep.episode_number];

                const today = new Date();
                today.setHours(0, 0, 0, 0);

                let airDate: Date | null = null;
                if (ep.air_date) {
                  const [year, month, day] = ep.air_date.split("-").map(Number);
                  airDate = new Date(year, month - 1, day);
                }

                const isUnreleased = airDate && airDate > today;
                const daysLeft =
                  isUnreleased && airDate
                    ? Math.round((airDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
                    : 0;

                return (
                  <div
                    key={ep.id}
                    className="flex items-center gap-2.5 sm:gap-4 p-1.5 sm:p-2.5 rounded-xl hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors cursor-pointer group"
                    onClick={() =>
                      router.push(
                        `/title/tv/${tvId}/season/${season.season_number}/episode/${ep.episode_number}`
                      )
                    }
                  >
                    <div className="relative w-20 sm:w-28 md:w-32 shrink-0 aspect-video bg-zinc-800/80 rounded-lg overflow-hidden shadow-sm">
                      {ep.still_path ? (
                        <img
                          src={`https://image.tmdb.org/t/p/w300${ep.still_path}`}
                          alt={ep.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-zinc-600">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 flex flex-col justify-center text-left min-w-0">
                      <div className="flex justify-between items-center w-full">
                        <div className="min-w-0 flex-1 pr-1.5 sm:pr-2">
                          <h4 className="text-xs sm:text-sm font-bold text-zinc-200 group-hover:text-white transition-colors line-clamp-2">
                            {ep.episode_number}. {ep.name}
                          </h4>
                          {ep.runtime > 0 && (
                            <p className="text-[10px] sm:text-xs font-medium text-zinc-500 mt-0.5">
                              {ep.runtime} min
                            </p>
                          )}
                        </div>

                        {isUnreleased ? (
                          <div className="shrink-0 flex items-center justify-center">
                            <span className="text-[9px] sm:text-xs font-bold text-white tracking-widest uppercase whitespace-nowrap">
                              {daysLeft === 0 ? "Today" : `${daysLeft} Days`}
                            </span>
                          </div>
                        ) : (
                          <button
                            onClick={(e) => handleToggleEpisode(e, ep.episode_number)}
                            disabled={isToggling}
                            className={`cursor-pointer ml-1 sm:ml-3 w-8 h-8 sm:w-8 sm:h-8 shrink-0 flex items-center justify-center rounded-full transition-all active:scale-90 border ${
                              isEpWatched
                                ? "bg-green-500 text-white border-green-500 hover:bg-green-600"
                                : "bg-zinc-800/60 text-zinc-400 border-zinc-700/80 hover:bg-zinc-700 hover:text-white"
                            }`}
                          >
                            {isToggling ? (
                              <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
                            ) : isEpWatched ? (
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            ) : (
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {episodes.length === 0 && !loading && !error && (
                <p className="text-sm text-zinc-500 italic">No episodes available.</p>
              )}
              {error && !loading && (
                <div className="flex flex-col items-center justify-center p-4">
                  <p className="text-sm text-red-400 mb-2">{error}</p>
                  <button
                    onClick={handleRetry}
                    className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-md text-xs font-bold transition-colors"
                  >
                    Retry
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showPromptModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 animate-in fade-in duration-200"
          onClick={(e) => {
            e.stopPropagation();
            setShowPromptModal(false);
            setPendingToggleEp(null);
          }}
        >
          <div
            className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                setShowPromptModal(false);
                setPendingToggleEp(null);
              }}
              className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
            <h3 className="text-xl font-bold text-white mb-2">Mark previous episodes?</h3>
            <p className="text-zinc-400 mb-8 text-sm leading-relaxed">
              It looks like you haven&apos;t watched all previous episodes in this season. Would you like to mark them as watched?
            </p>
            <div className="flex justify-end items-center gap-2 font-bold text-[11px] tracking-widest mt-2">
              <button
                onClick={() => handlePromptAction("never")}
                className="px-3 py-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors uppercase"
              >
                Never
              </button>
              <button
                onClick={() => handlePromptAction("no")}
                className="px-4 py-2 text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded transition-colors uppercase"
              >
                No
              </button>
              <button
                onClick={() => handlePromptAction("yes")}
                className="px-4 py-2 text-black bg-white hover:bg-zinc-200 rounded transition-colors uppercase shadow-sm"
              >
                Mark All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
