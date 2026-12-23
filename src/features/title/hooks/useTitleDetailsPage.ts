"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RootState } from "@/store";
import { setUser } from "@/store/slices/authSlice";
import { api } from "@/lib/api";
import { profileService } from "@/features/profile/api/profile.service";
import { extractDominantColor } from "@/utils/colorExtractor";
import { shouldAutoplayTrailer } from "@/utils/autoplaySettings";
import { extractMainComposer, selectBestTitleLogo } from "../utils/titleHelpers";

export type WatchedEpisodeRef = { season: number; episode: number };

export function useTitleDetailsPage(mediaType: string, id: string) {
  const dispatch = useDispatch();
  const { user, isLoading: isAuthLoading } = useSelector((state: RootState) => state.auth);
  const router = useRouter();
  const queryClient = useQueryClient();

  const [isTogglingFavorite, setIsTogglingFavorite] = useState(false);
  const [soundtrackUrl, setSoundtrackUrl] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isWatched, setIsWatched] = useState(false);
  const [watchedEpisodes, setWatchedEpisodes] = useState<WatchedEpisodeRef[]>([]);
  const [ignorePrompt, setIgnorePrompt] = useState(false);
  const [isTogglingWatched, setIsTogglingWatched] = useState(false);
  const [userCountry, setUserCountry] = useState("US");
  const [dominantColor, setDominantColor] = useState<string | null>(null);
  const [showVideo, setShowVideo] = useState(false);
  const [videoKey, setVideoKey] = useState(0);
  const [isMovieReactionDrawerOpen, setIsMovieReactionDrawerOpen] = useState(false);
  const [isRefreshingSoundtrack, setIsRefreshingSoundtrack] = useState(false);
  const [isPlayingSoundtrack, setIsPlayingSoundtrack] = useState(false);
  const [soundtrackProgress, setSoundtrackProgress] = useState(0);
  const [soundtrackDuration, setSoundtrackDuration] = useState(0);

  const initialMount = useRef(true);
  const prevWatchedCount = useRef(0);

  const isFavorite = Boolean(
    user
      ? mediaType === "tv"
        ? user.favoriteShows?.includes(id.toString())
        : user.favoriteMovies?.includes(id.toString())
      : false
  );

  const {
    data: titleDetailsQuery,
    isLoading: isDetailsLoading,
    isError: isDetailsError,
    error: detailsError,
  } = useQuery({
    queryKey: ["title-details", mediaType, id],
    queryFn: async () => {
      const [detailsRes, watchedRes] = await Promise.all([
        api.get(`/tmdb/title/${mediaType}/${id}`),
        user
          ? api
              .get(`/tracking/watched/status/${mediaType}/${id}`)
              .catch(() => ({ data: { watched: false, watchedEpisodes: [] } }))
          : Promise.resolve({ data: { watched: false, watchedEpisodes: [] } }),
      ]);
      return {
        details: detailsRes.data,
        watchedStatus: watchedRes.data,
      };
    },
    enabled: !!(mediaType && id && !isAuthLoading),
    retry: 2,
    retryDelay: 1500,
    staleTime: 1000 * 60 * 5,
  });

  const details = titleDetailsQuery?.details || null;
  const errorStatus = isDetailsError
    ? (detailsError as any)?.response?.status === 404
      ? 404
      : 500
    : null;

  const movieCast = useMemo(() => {
    if (!details?.credits?.cast || !Array.isArray(details.credits.cast)) return [];
    return details.credits.cast.map((c: any) => ({
      id: c.id,
      name: c.character || c.name,
      actorName: c.name || c.original_name,
      profilePath: c.profile_path || null,
    }));
  }, [details?.credits?.cast]);

  const titleLogo = useMemo(
    () => selectBestTitleLogo(details?.images?.logos, details?.original_language),
    [details?.images?.logos, details?.original_language]
  );

  const mainComposer = useMemo(() => extractMainComposer(details), [details]);

  const trailer =
    details?.videos?.results?.find((v: any) => v.site === "YouTube" && v.type === "Trailer") ||
    details?.videos?.results?.find((v: any) => v.site === "YouTube");

  // TV series completion celebration confetti
  useEffect(() => {
    if (initialMount.current) {
      if (details) {
        initialMount.current = false;
        prevWatchedCount.current = watchedEpisodes.length;
      }
      return;
    }

    if (mediaType === "tv" && details?.number_of_episodes > 0) {
      const isComplete = watchedEpisodes.length === details.number_of_episodes;
      const wasComplete = prevWatchedCount.current === details.number_of_episodes;

      if (isComplete && !wasComplete && watchedEpisodes.length > 0 && typeof window !== "undefined") {
        const triggerConfetti = () => {
          (window as any).confetti({
            particleCount: 200,
            spread: 120,
            origin: { y: 0.4 },
            colors: ["#22c55e", "#ffffff", "#eab308", "#3b82f6"],
            zIndex: 99999,
          });
        };

        if (!(window as any).confetti) {
          const script = document.createElement("script");
          script.src =
            "https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js";
          script.onload = triggerConfetti;
          document.body.appendChild(script);
        } else {
          triggerConfetti();
        }
      }

      prevWatchedCount.current = watchedEpisodes.length;
    }
  }, [watchedEpisodes.length, details?.number_of_episodes, mediaType, details]);

  // Detect user country for streaming providers
  useEffect(() => {
    fetch("https://ipapi.co/country/")
      .then((res) => res.text())
      .then((country) => {
        if (country && country.length === 2) {
          setUserCountry(country.toUpperCase());
        }
      })
      .catch(() => {
        const lang = navigator.language;
        if (lang && lang.includes("-")) {
          setUserCountry(lang.split("-")[1].toUpperCase());
        }
      });
  }, []);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 150);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.push("/");
    }
  }, [user, isAuthLoading, router]);

  useEffect(() => {
    if (titleDetailsQuery?.watchedStatus) {
      setIsWatched(titleDetailsQuery.watchedStatus.watched);
      if (titleDetailsQuery.watchedStatus.watchedEpisodes) {
        setWatchedEpisodes(titleDetailsQuery.watchedStatus.watchedEpisodes);
      }
      if (titleDetailsQuery.watchedStatus.ignorePreviousEpisodesPrompt !== undefined) {
        setIgnorePrompt(titleDetailsQuery.watchedStatus.ignorePreviousEpisodesPrompt);
      }
    }
  }, [titleDetailsQuery?.watchedStatus]);

  const { data: soundtrackData, isLoading: isLoadingSoundtrack } = useQuery({
    queryKey: ["soundtrack", details?.title || details?.name, mainComposer?.name],
    queryFn: async () => {
      const titleToSearch = details.title || details.name;
      const composerParam = mainComposer?.name
        ? `&composer=${encodeURIComponent(mainComposer.name)}`
        : "";
      const res = await api.get(
        `/youtube/soundtrack?q=${encodeURIComponent(titleToSearch)}${composerParam}`
      );
      return res.data?.url || null;
    },
    enabled: !!details,
    staleTime: 1000 * 60 * 60 * 24,
  });

  useEffect(() => {
    if (soundtrackData) {
      setSoundtrackUrl(soundtrackData);
    }
  }, [soundtrackData]);

  const handleRefreshSoundtrack = async () => {
    if (!details || isRefreshingSoundtrack) return;
    try {
      setIsRefreshingSoundtrack(true);
      const titleToSearch = details.title || details.name;
      const composerParam = mainComposer?.name
        ? `&composer=${encodeURIComponent(mainComposer.name)}`
        : "";
      const res = await api.get(
        `/youtube/soundtrack?q=${encodeURIComponent(titleToSearch)}${composerParam}&refresh=true`
      );
      if (res.data?.url) {
        setSoundtrackUrl(res.data.url);
        setIsPlayingSoundtrack(false);
      }
    } catch (err) {
      console.error("Failed to refresh soundtrack:", err);
    } finally {
      setIsRefreshingSoundtrack(false);
    }
  };

  useEffect(() => {
    if (trailer && !showVideo && shouldAutoplayTrailer()) {
      const timer = setTimeout(() => setShowVideo(true), 2500);
      return () => clearTimeout(timer);
    }
  }, [trailer, showVideo, videoKey]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== "https://www.youtube.com") return;
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        const isEnded =
          (data.event === "onStateChange" && data.info === 0) ||
          (data.event === "infoDelivery" && data.info?.playerState === 0);

        if (isEnded) {
          setShowVideo(false);
          setTimeout(() => setVideoKey((prev) => prev + 1), 1000);
        }
      } catch {}
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  useEffect(() => {
    if (details?.backdrop_path) {
      extractDominantColor(`https://image.tmdb.org/t/p/w92${details.backdrop_path}`).then((color) => {
        if (color) setDominantColor(color);
      });
    }
  }, [details?.backdrop_path]);

  const handleToggleWatched = async () => {
    if (!user) return router.push("/login");
    setIsTogglingWatched(true);
    try {
      const res = await api.post(`/tracking/watched/toggle`, {
        tmdbId: id,
        mediaType,
        runtime: details.runtime || 0,
      });
      setIsWatched(res.data.watched);
      if (mediaType === "tv") {
        setWatchedEpisodes(res.data.watchedEpisodes || []);
      } else if (mediaType === "movie" && res.data.watched) {
        setIsMovieReactionDrawerOpen(true);
      }

      queryClient.setQueryData(["title-details", mediaType, id], (oldData: any) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          watchedStatus: {
            ...oldData.watchedStatus,
            watched: res.data.watched,
            watchedEpisodes:
              res.data.watchedEpisodes || oldData.watchedStatus?.watchedEpisodes || [],
          },
        };
      });
      queryClient.invalidateQueries({ queryKey: ["profile", "history"] });
      queryClient.invalidateQueries({ queryKey: ["profile", "stats"] });
      queryClient.invalidateQueries({ queryKey: ["watchlist"] });
      queryClient.invalidateQueries({ queryKey: ["franchise-card-progress"] });
    } catch (error) {
      console.error("Failed to toggle watched status", error);
    } finally {
      setIsTogglingWatched(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!user) return router.push("/login");
    setIsTogglingFavorite(true);
    try {
      const updatedUser = await profileService.toggleFavorite(
        {
          type: mediaType === "tv" ? "shows" : "movies",
          tmdbId: id.toString(),
        } as any,
        !isFavorite
      );
      dispatch(setUser(updatedUser));
    } catch (error) {
      console.error("Failed to toggle favorite", error);
    } finally {
      setIsTogglingFavorite(false);
    }
  };

  return {
    user,
    isAuthLoading,
    details,
    isLoading: isDetailsLoading,
    errorStatus,
    isScrolled,
    dominantColor,
    userCountry,
    movieCast,
    titleLogo,
    mainComposer,
    trailer,
    showVideo,
    setShowVideo,
    videoKey,
    isFavorite,
    isTogglingFavorite,
    handleToggleFavorite,
    isWatched,
    isTogglingWatched,
    handleToggleWatched,
    watchedEpisodes,
    setWatchedEpisodes,
    ignorePrompt,
    setIgnorePrompt,
    isMovieReactionDrawerOpen,
    setIsMovieReactionDrawerOpen,
    soundtrackUrl,
    isLoadingSoundtrack,
    isRefreshingSoundtrack,
    handleRefreshSoundtrack,
    isPlayingSoundtrack,
    setIsPlayingSoundtrack,
    soundtrackProgress,
    setSoundtrackProgress,
    soundtrackDuration,
    setSoundtrackDuration,
  };
}
