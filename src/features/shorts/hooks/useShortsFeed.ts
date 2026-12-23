"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { tmdbService } from "@/services/tmdb.service";
import { useToggleWatchlist } from "@/hooks/useToggleWatchlist";
import { SHORTS_CACHE_KEY, TrailerItem, shuffleTrailers } from "../types";

/**
 * Manages Shorts vertical feed state: initial shuffled fetch & session restore,
 * infinite pagination, YouTube IFrame postMessage playback/audio sync, keyboard navigation,
 * orientation toggle, and watchlist/double-tap interactions.
 */
export function useShortsFeed() {
  const router = useRouter();
  const { user } = useSelector((state: RootState) => state.auth);
  const toggleWatchlistMutation = useToggleWatchlist();

  const [trailers, setTrailers] = useState<TrailerItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [showHeartAnim, setShowHeartAnim] = useState(false);
  const [isAddToListModalOpen, setIsAddToListModalOpen] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  const [failedTrailers, setFailedTrailers] = useState<Record<number, boolean>>({});
  const [playingTrailers, setPlayingTrailers] = useState<Record<number, boolean>>({});

  const containerRef = useRef<HTMLDivElement>(null);
  const isMutedRef = useRef(isMuted);
  const activeIndexRef = useRef(activeIndex);
  const hasRestoredScrollRef = useRef(false);
  const lastTapRef = useRef<number>(0);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  const sendIframeCommand = useCallback((index: number, func: string, args: unknown = "") => {
    const iframe = document.getElementById(`trailer-iframe-${index}`) as HTMLIFrameElement | null;
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: "command", func, args }),
        "*"
      );
    }
  }, []);

  const sendIframeListening = useCallback((index: number) => {
    const iframe = document.getElementById(`trailer-iframe-${index}`) as HTMLIFrameElement | null;
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: "listening", id: index }),
        "*"
      );
    }
  }, []);

  // Restore cached feed when returning from a title page, otherwise fetch and shuffle
  useEffect(() => {
    let isMounted = true;

    try {
      const cached = sessionStorage.getItem(SHORTS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed?.trailers) && parsed.trailers.length > 0) {
          const savedIndex = Math.max(
            0,
            Math.min(Number(parsed.activeIndex) || 0, parsed.trailers.length - 1)
          );
          setTrailers(parsed.trailers);
          setPage(parsed.page || 1);
          setHasMore(parsed.hasMore ?? true);
          setActiveIndex(savedIndex);
          setIsLoading(false);
          requestAnimationFrame(() => {
            if (containerRef.current) {
              containerRef.current.scrollTop = savedIndex * containerRef.current.clientHeight;
            }
          });
          return;
        }
      }
    } catch {
      // Ignore invalid sessionStorage data
    }

    const fetchInitial = async () => {
      try {
        setIsLoading(true);
        const data = await tmdbService.getTrailers(1);
        if (isMounted) {
          const rawItems: TrailerItem[] = data.results || [];
          setTrailers(shuffleTrailers(rawItems));
          setHasMore(rawItems.length > 0);
          setPage(1);
        }
      } catch (err) {
        console.error("Failed to load trailers:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchInitial();
    return () => {
      isMounted = false;
    };
  }, []);

  // Persist current Shorts feed & activeIndex in sessionStorage
  useEffect(() => {
    if (trailers.length === 0) return;
    try {
      sessionStorage.setItem(
        SHORTS_CACHE_KEY,
        JSON.stringify({ trailers, page, hasMore, activeIndex })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [trailers, page, hasMore, activeIndex]);

  const fetchMore = useCallback(async () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    const nextPage = page + 1;
    try {
      const data = await tmdbService.getTrailers(nextPage);
      const newItems: TrailerItem[] = data.results || [];
      if (newItems.length === 0) {
        setHasMore(false);
      } else {
        const shuffledNew = shuffleTrailers(newItems);
        setTrailers((prev) => {
          const existingIds = new Set(prev.map((t) => `${t.media_type}-${t.id}`));
          const unique = shuffledNew.filter((t) => !existingIds.has(`${t.media_type}-${t.id}`));
          return [...prev, ...unique];
        });
        setPage(nextPage);
      }
    } catch (err) {
      console.error("Failed to fetch more trailers:", err);
    } finally {
      setIsLoadingMore(false);
    }
  }, [page, hasMore, isLoadingMore]);

  const scrollToIndex = useCallback(
    (index: number) => {
      if (!containerRef.current) return;
      const targetIndex = Math.max(0, Math.min(index, trailers.length - 1));
      const { clientHeight } = containerRef.current;
      containerRef.current.scrollTo({
        top: targetIndex * clientHeight,
        behavior: "smooth",
      });
    },
    [trailers.length]
  );

  // Restore scroll position once containerRef mounts after loading from sessionStorage
  useEffect(() => {
    if (isLoading || hasRestoredScrollRef.current) return;
    const el = containerRef.current;
    if (!el) return;
    hasRestoredScrollRef.current = true;
    if (activeIndex > 0) {
      requestAnimationFrame(() => {
        el.scrollTop = activeIndex * el.clientHeight;
      });
    }
  }, [isLoading, activeIndex]);

  // Keep scroll position locked to activeIndex when toggling portrait <-> landscape
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const raf = requestAnimationFrame(() => {
      el.scrollTop = activeIndexRef.current * el.clientHeight;
    });
    return () => cancelAnimationFrame(raf);
  }, [isLandscape]);

  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    const { scrollTop, clientHeight } = containerRef.current;
    if (clientHeight === 0) return;
    const newIndex = Math.round(scrollTop / clientHeight);
    if (newIndex !== activeIndex && newIndex >= 0 && newIndex < trailers.length) {
      sendIframeCommand(activeIndex, "pauseVideo");
      setActiveIndex(newIndex);
      setIsPlaying(true);
      if (newIndex >= trailers.length - 3) {
        fetchMore();
      }
    }
  }, [activeIndex, trailers.length, sendIframeCommand, fetchMore]);

  // Carry unmuted audio forward across slides
  useEffect(() => {
    if (isMutedRef.current) return;

    const delays = [150, 400, 750, 1200, 1800, 2500, 3500];
    const timers = delays.map((delay) =>
      setTimeout(() => {
        if (!isMutedRef.current) {
          sendIframeCommand(activeIndex, "unMute");
          sendIframeCommand(activeIndex, "setVolume", [100]);
        }
      }, delay)
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [activeIndex, sendIframeCommand]);

  // Back navigation that bypasses iframe history entries
  const handleBack = useCallback(
    (e?: React.MouseEvent) => {
      if (e) {
        e.stopPropagation();
        e.preventDefault();
      }
      try {
        sessionStorage.removeItem(SHORTS_CACHE_KEY);
      } catch {
        // Ignore
      }
      try {
        if (typeof window !== "undefined" && document.referrer) {
          const referrerUrl = new URL(document.referrer);
          if (referrerUrl.host === window.location.host && referrerUrl.pathname !== "/shorts") {
            router.push(referrerUrl.pathname + referrerUrl.search);
            return;
          }
        }
      } catch {
        // Fallback
      }
      router.push("/discover");
    },
    [router]
  );

  const togglePlay = useCallback(
    (e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      setIsPlaying((prev) => {
        const next = !prev;
        sendIframeCommand(activeIndexRef.current, next ? "playVideo" : "pauseVideo");
        return next;
      });
    },
    [sendIframeCommand]
  );

  const toggleMute = useCallback(
    (e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      const next = !isMutedRef.current;
      setIsMuted(next);
      isMutedRef.current = next;
      sendIframeCommand(activeIndexRef.current, next ? "mute" : "unMute");
      if (!next) {
        sendIframeCommand(activeIndexRef.current, "setVolume", [100]);
      }
    },
    [sendIframeCommand]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      } else if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        toggleMute();
      } else if (e.key === "Escape") {
        if (isLandscape) {
          setIsLandscape(false);
        } else {
          handleBack();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, handleBack, scrollToIndex, isLandscape, togglePlay, toggleMute]);

  // Trigger playback when activeIndex changes (for preloaded iframes)
  useEffect(() => {
    sendIframeCommand(activeIndex, "playVideo");
    if (!isMutedRef.current) {
      sendIframeCommand(activeIndex, "unMute");
      sendIframeCommand(activeIndex, "setVolume", [100]);
    }
    const fallbackTimer = setTimeout(() => {
      setPlayingTrailers((prev) => (prev[activeIndex] ? prev : { ...prev, [activeIndex]: true }));
    }, 1500);
    return () => clearTimeout(fallbackTimer);
  }, [activeIndex, sendIframeCommand]);

  // Listen for YouTube IFrame embed errors and ready/playing events
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;

        const candidateIndices = [activeIndex, activeIndex + 1];
        const sourceIndex =
          candidateIndices.find((idx) => {
            const el = document.getElementById(`trailer-iframe-${idx}`) as HTMLIFrameElement | null;
            return el?.contentWindow && el.contentWindow === event.source;
          }) ?? activeIndex;

        if (
          data?.event === "onError" ||
          data?.info === 150 ||
          data?.info === 101 ||
          data?.info === 100 ||
          data?.info === 2
        ) {
          setFailedTrailers((prev) => ({ ...prev, [sourceIndex]: true }));
          return;
        }

        const playerState = typeof data?.info === "number" ? data.info : data?.info?.playerState;

        if (playerState === 1) {
          setPlayingTrailers((prev) => (prev[sourceIndex] ? prev : { ...prev, [sourceIndex]: true }));
        }

        if (
          sourceIndex === activeIndex &&
          (data?.event === "onReady" || data?.event === "initialDelivery")
        ) {
          sendIframeCommand(activeIndex, "playVideo");
        }

        if (
          sourceIndex === activeIndex &&
          !isMutedRef.current &&
          (data?.event === "onReady" ||
            data?.event === "initialDelivery" ||
            playerState === 1 ||
            playerState === 3)
        ) {
          sendIframeCommand(activeIndex, "unMute");
          sendIframeCommand(activeIndex, "setVolume", [100]);
        }
      } catch {
        // Ignore non-JSON messages
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [activeIndex, sendIframeCommand]);

  const currentItem = trailers[activeIndex];
  const isShow = currentItem?.media_type === "tv";
  const watchlist = isShow ? user?.watchlistShows || [] : user?.watchlistMovies || [];
  const isAdded = currentItem ? watchlist.includes(currentItem.id.toString()) : false;

  const handleToggleWatchlist = useCallback(
    (e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      if (!currentItem) return;
      toggleWatchlistMutation.mutate({
        tmdbId: currentItem.id,
        mediaType: currentItem.media_type,
        isAdded,
      });
    },
    [currentItem, isAdded, toggleWatchlistMutation]
  );

  const handleCardTap = useCallback(() => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      if (!isAdded) {
        handleToggleWatchlist();
      }
      setShowHeartAnim(true);
      setTimeout(() => setShowHeartAnim(false), 900);
    } else {
      togglePlay();
    }
    lastTapRef.current = now;
  }, [isAdded, handleToggleWatchlist, togglePlay]);

  const handleIframeLoad = useCallback(
    (index: number) => {
      sendIframeListening(index);
      if (index === activeIndexRef.current) {
        sendIframeCommand(index, "playVideo");
        if (!isMutedRef.current) {
          sendIframeCommand(index, "unMute");
          sendIframeCommand(index, "setVolume", [100]);
        }
      }
    },
    [sendIframeListening, sendIframeCommand]
  );

  return {
    containerRef,
    trailers,
    currentItem,
    activeIndex,
    isLoading,
    isPlaying,
    isMuted,
    isLandscape,
    setIsLandscape,
    isAdded,
    isTogglingWatchlist: toggleWatchlistMutation.isPending,
    showHeartAnim,
    isAddToListModalOpen,
    setIsAddToListModalOpen,
    failedTrailers,
    playingTrailers,
    handleScroll,
    scrollToIndex,
    handleBack,
    toggleMute,
    handleToggleWatchlist,
    handleCardTap,
    handleIframeLoad,
  };
}
