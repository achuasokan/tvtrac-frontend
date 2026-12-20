"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, useMotionTemplate } from "framer-motion";
import { api } from "@/lib/api";
import { Dices, X, Star, ArrowRight } from "lucide-react";

interface RandomPickButtonProps {
  ids: (string | number)[];
  mediaType: "tv" | "movie";
}

interface PickedTitle {
  id: number | string;
  mediaType: "tv" | "movie";
  title: string;
  year: string;
  rating: number | null;
  metaExtra: string | null;
  genres: string[];
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
}

function formatRuntime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function mapToPickedTitle(details: any, mediaType: "tv" | "movie"): PickedTitle {
  const dateStr = details.release_date || details.first_air_date || "";
  let metaExtra: string | null = null;
  if (mediaType === "movie" && typeof details.runtime === "number" && details.runtime > 0) {
    metaExtra = formatRuntime(details.runtime);
  } else if (mediaType === "tv" && typeof details.number_of_seasons === "number" && details.number_of_seasons > 0) {
    metaExtra = `${details.number_of_seasons} ${details.number_of_seasons === 1 ? "Season" : "Seasons"}`;
  }

  const genres = Array.isArray(details.genres)
    ? details.genres
        .map((g: any) => (typeof g === "string" ? g : g?.name))
        .filter(Boolean)
        .slice(0, 2)
    : [];

  return {
    id: details.id,
    mediaType,
    title: details.title || details.name || "Untitled",
    year: dateStr ? dateStr.split("-")[0] : "",
    rating:
      typeof details.vote_average === "number" && details.vote_average > 0
        ? details.vote_average
        : null,
    metaExtra,
    genres,
    overview: details.overview || "",
    posterPath: details.poster_path || null,
    backdropPath: details.backdrop_path || null,
  };
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const STEP_DELAYS_MS = [75, 90, 115, 150, 200, 270];

export function RandomPickButton({ ids, mediaType }: RandomPickButtonProps) {
  const router = useRouter();
  const pool = ids.map(String);
  const poolKey = `${mediaType}:${pool.join(",")}`;

  const [isOpen, setIsOpen] = useState(false);
  const [phase, setPhase] = useState<"fetching" | "shuffling" | "revealed" | "error">("fetching");
  const [displayCard, setDisplayCard] = useState<PickedTitle | null>(null);
  const [reelCards, setReelCards] = useState<PickedTitle[]>([]);
  const [reelIndex, setReelIndex] = useState(0);
  const [lastPickedId, setLastPickedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [diceRollCount, setDiceRollCount] = useState(0);

  // Reset stale posters whenever the active pool changes (e.g., user changed filters or tab)
  useEffect(() => {
    setDisplayCard(null);
    setReelCards([]);
    setLastPickedId(null);
    setError(null);
  }, [poolKey]);

  const cancelRef = useRef(false);
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const batchCacheRef = useRef<Record<string, PickedTitle>>({});
  const [isHoveringPoster, setIsHoveringPoster] = useState(false);

  // Smooth 60fps 3D tilt & specular sheen motion values (zero React re-renders)
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 220, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 220, damping: 22 });
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [10, -10]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const shineX = useTransform(smoothX, [-0.5, 0.5], [0, 100]);
  const shineY = useTransform(smoothY, [-0.5, 0.5], [0, 100]);
  const sheenBackground = useMotionTemplate`radial-gradient(circle at ${shineX}% ${shineY}%, rgba(255,255,255,0.22), transparent 60%)`;

  const handlePosterMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (phase !== "revealed") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handlePosterMouseLeave = () => {
    setIsHoveringPoster(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  const clearTimers = () => {
    timeoutsRef.current.forEach((t) => clearTimeout(t));
    timeoutsRef.current = [];
  };

  useEffect(() => {
    return () => {
      cancelRef.current = true;
      clearTimers();
    };
  }, []);

  const handleClose = useCallback(() => {
    cancelRef.current = true;
    clearTimers();
    setIsOpen(false);
  }, []);

  const handlePick = useCallback(async () => {
    if (pool.length === 0 || phase === "shuffling" || (isOpen && phase === "fetching")) return;

    cancelRef.current = false;
    clearTimers();
    setDiceRollCount((c) => c + 1);
    setIsOpen(true);
    setPhase("fetching");
    setError(null);

    // Build a batch of up to 7 unique IDs, guaranteeing winner !== lastPickedId when possible
    const winnerCandidates =
      pool.length > 1 && lastPickedId
        ? pool.filter((id) => id !== lastPickedId)
        : pool;
    const winnerId = winnerCandidates[Math.floor(Math.random() * winnerCandidates.length)];
    const otherIds = shuffleArray(pool.filter((id) => id !== winnerId)).slice(0, 6);
    const batchIds = [...otherIds, winnerId];

    // Check how many IDs are already cached for instant 0ms reshuffling
    const cachedReady = otherIds
      .map((id) => batchCacheRef.current[`${mediaType}-${id}`])
      .filter(Boolean);
    const cachedWinner = batchCacheRef.current[`${mediaType}-${winnerId}`];

    try {
      let validTitles: PickedTitle[] = [];
      let winner: PickedTitle | undefined;

      if (cachedWinner && cachedReady.length >= Math.min(3, pool.length - 1)) {
        validTitles = [...cachedReady, cachedWinner];
        winner = cachedWinner;
      } else {
        const res = await api.post("/tmdb/batch", {
          items: batchIds.map((tmdbId) => ({ tmdbId, mediaType })),
        });
        if (cancelRef.current) return;

        const detailsMap = res.data || {};
        batchIds.forEach((id) => {
          const d = detailsMap[`${mediaType}-${id}`];
          if (d && d.id && (d.poster_path || d.backdrop_path)) {
            batchCacheRef.current[`${mediaType}-${id}`] = mapToPickedTitle(d, mediaType);
          }
        });

        validTitles = batchIds
          .map((id) => batchCacheRef.current[`${mediaType}-${id}`])
          .filter(Boolean);

        const winnerDetails = detailsMap[`${mediaType}-${winnerId}`];
        winner =
          winnerDetails && winnerDetails.id
            ? mapToPickedTitle(winnerDetails, mediaType)
            : validTitles[validTitles.length - 1];
      }

      if (!winner) {
        throw new Error("No titles loaded");
      }

      setLastPickedId(String(winner.id));

      // Preload poster images quickly so the reel never flashes blank frames
      const reelPool = validTitles.filter((t) => String(t.id) !== String(winner.id));
      const preloadTargets = [...reelPool, winner];
      await Promise.race([
        Promise.all(
          preloadTargets.map(
            (item) =>
              new Promise<void>((resolve) => {
                const art = item.posterPath || item.backdropPath;
                if (!art) return resolve();
                const img = new Image();
                img.onload = () => resolve();
                img.onerror = () => resolve();
                img.src = `https://image.tmdb.org/t/p/w500${art}`;
              })
          )
        ),
        new Promise<void>((resolve) => setTimeout(resolve, 650)),
      ]);
      if (cancelRef.current) return;

      // Build the visible reel sequence ending cleanly on the winner
      const reel: PickedTitle[] = [];
      if (reelPool.length > 0) {
        for (let i = 0; i < Math.min(6, Math.max(4, reelPool.length)); i++) {
          reel.push(reelPool[i % reelPool.length]);
        }
      }
      reel.push(winner);

      // Step through the real poster cards with realistic deceleration
      setReelCards(validTitles);
      setPhase("shuffling");
      let elapsed = 0;
      reel.forEach((card, idx) => {
        const isLast = idx === reel.length - 1;
        const t = setTimeout(() => {
          if (cancelRef.current) return;
          setDisplayCard(card);
          setReelIndex((n) => n + 1);
          if (isLast) {
            setPhase("revealed");
            if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
              try {
                navigator.vibrate(20);
              } catch {
                // Ignore unsupported vibration errors
              }
            }
          }
        }, elapsed);
        timeoutsRef.current.push(t);
        elapsed += STEP_DELAYS_MS[idx] ?? 240;
      });
    } catch {
      if (cancelRef.current) return;
      setDisplayCard(null);
      setError("Couldn't shuffle your watchlist. Try again.");
      setPhase("error");
    }
  }, [pool, lastPickedId, mediaType, phase, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, handleClose]);

  if (pool.length < 2) return null;

  const artwork = displayCard?.posterPath || displayCard?.backdropPath;
  const isSpinning = phase === "fetching" || phase === "shuffling";

  return (
    <>
      <motion.button
        type="button"
        onClick={handlePick}
        whileTap={{ scale: 0.94 }}
        title={`Pick a random ${mediaType === "movie" ? "movie" : "show"}`}
        aria-label={`Pick a random ${mediaType === "movie" ? "movie" : "show"}`}
        className="flex items-center justify-center gap-1.5 h-[26px] px-2.5 bg-[#111111] rounded border border-zinc-800/60 text-zinc-300 hover:text-[#2dd4bf] hover:border-[#2dd4bf]/40 transition-colors cursor-pointer shadow-sm shrink-0"
      >
        <motion.span
          key={diceRollCount}
          initial={{ rotate: 0, scale: 1 }}
          animate={{
            rotate: diceRollCount > 0 ? 360 : 0,
            scale: diceRollCount > 0 ? [1, 1.25, 1] : 1,
          }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex items-center justify-center"
        >
          <Dices size={13} />
        </motion.span>
        <span className="text-[11px] font-semibold tracking-wide leading-none">
          Pick
        </span>
      </motion.button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 bg-black/90 backdrop-blur-xl overflow-hidden"
                onClick={handleClose}
              >
                {/* Ambient Color Glow + Overhead Spotlight Cone on Winner Reveal */}
                <AnimatePresence>
                  {artwork && phase === "revealed" && (
                    <>
                      <motion.img
                        key={`glow-${displayCard?.id}`}
                        src={`https://image.tmdb.org/t/p/w300${artwork}`}
                        alt=""
                        aria-hidden="true"
                        initial={{ opacity: 0, scale: 1.2 }}
                        animate={{ opacity: 0.35, scale: 1.4 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.55, ease: "easeOut" }}
                        className="pointer-events-none absolute inset-0 w-full h-full object-cover blur-3xl"
                      />
                      <motion.div
                        key={`spotlight-${displayCard?.id}`}
                        aria-hidden="true"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.65, ease: "easeOut" }}
                        style={{
                          background:
                            "radial-gradient(ellipse 60% 55% at 50% 0%, rgba(255,255,255,0.18), transparent 70%)",
                        }}
                        className="pointer-events-none absolute inset-0"
                      />
                    </>
                  )}
                </AnimatePresence>

                {/* Safe-Area Close Button (never clipped on phones) */}
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close"
                  className="absolute top-[max(2.5rem,env(safe-area-inset-top))] right-5 sm:top-6 sm:right-6 z-30 w-9 h-9 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                >
                  <X size={18} />
                </button>

                <div
                  className="relative flex flex-col md:flex-row items-center justify-center gap-5 md:gap-10 w-full max-w-[260px] sm:max-w-[280px] md:max-w-3xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Poster Frame (100% pure artwork, zero overlapping text) */}
                  <div
                    className="relative w-full md:w-[300px] lg:w-[320px] shrink-0 aspect-[2/3]"
                    style={{ perspective: 1000 }}
                    onMouseMove={handlePosterMouseMove}
                    onMouseEnter={() => {
                      if (phase === "revealed") setIsHoveringPoster(true);
                    }}
                    onMouseLeave={handlePosterMouseLeave}
                  >
                    {/* Real Poster Fanned Back Deck Cards while shuffling */}
                    <AnimatePresence>
                      {isSpinning && (() => {
                        const leftArt =
                          reelCards.length > 0
                            ? reelCards[(reelIndex + 1) % reelCards.length]?.posterPath ||
                            reelCards[(reelIndex + 1) % reelCards.length]?.backdropPath
                            : null;
                        const rightArt =
                          reelCards.length > 1
                            ? reelCards[(reelIndex + 2) % reelCards.length]?.posterPath ||
                            reelCards[(reelIndex + 2) % reelCards.length]?.backdropPath
                            : leftArt;

                        return (
                          <>
                            <motion.div
                              initial={{ opacity: 0, rotate: 0, scale: 0.9 }}
                              animate={{
                                opacity: 0.85,
                                rotate: [-8, -13, -8],
                                x: [-20, -32, -20],
                                scale: 0.9,
                              }}
                              exit={{ opacity: 0, rotate: 0, x: 0, scale: 0.88 }}
                              transition={{
                                rotate: { duration: 0.65, repeat: Infinity, ease: "easeInOut" },
                                x: { duration: 0.65, repeat: Infinity, ease: "easeInOut" },
                                opacity: { duration: 0.25 },
                              }}
                              className="absolute inset-0 rounded-tl-3xl rounded-br-3xl rounded-tr-lg rounded-bl-lg overflow-hidden bg-zinc-900 border border-white/20 pointer-events-none shadow-2xl"
                            >
                              {leftArt && (
                                <img
                                  src={`https://image.tmdb.org/t/p/w300${leftArt}`}
                                  alt=""
                                  aria-hidden="true"
                                  className="w-full h-full object-cover opacity-65 brightness-75"
                                />
                              )}
                            </motion.div>
                            <motion.div
                              initial={{ opacity: 0, rotate: 0, scale: 0.9 }}
                              animate={{
                                opacity: 0.9,
                                rotate: [8, 13, 8],
                                x: [20, 32, 20],
                                scale: 0.92,
                              }}
                              exit={{ opacity: 0, rotate: 0, x: 0, scale: 0.88 }}
                              transition={{
                                rotate: { duration: 0.65, repeat: Infinity, ease: "easeInOut", delay: 0.1 },
                                x: { duration: 0.65, repeat: Infinity, ease: "easeInOut", delay: 0.1 },
                                opacity: { duration: 0.25 },
                              }}
                              className="absolute inset-0 rounded-tl-3xl rounded-br-3xl rounded-tr-lg rounded-bl-lg overflow-hidden bg-zinc-900 border border-white/20 pointer-events-none shadow-2xl"
                            >
                              {rightArt && (
                                <img
                                  src={`https://image.tmdb.org/t/p/w300${rightArt}`}
                                  alt=""
                                  aria-hidden="true"
                                  className="w-full h-full object-cover opacity-70 brightness-75"
                                />
                              )}
                            </motion.div>
                          </>
                        );
                      })()}
                    </AnimatePresence>

                    <motion.div
                      initial={{ scale: 0.92, opacity: 0, y: 14 }}
                      animate={{
                        scale: phase === "revealed" ? [1.08, 1] : 1,
                        opacity: 1,
                        y: phase === "revealed" ? [-14, 0] : 0,
                      }}
                      exit={{ scale: 0.92, opacity: 0, y: 10 }}
                      transition={{
                        duration: phase === "revealed" ? 0.55 : 0.3,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{
                        rotateX: phase === "revealed" ? rotateX : 0,
                        rotateY: phase === "revealed" ? rotateY : 0,
                        transformStyle: "preserve-3d",
                      }}
                      onClick={() => {
                        if (phase === "revealed" && displayCard) {
                          handleClose();
                          router.push(`/title/${displayCard.mediaType}/${displayCard.id}`);
                        }
                      }}
                      className={`relative w-full h-full rounded-tl-3xl rounded-br-3xl rounded-tr-lg rounded-bl-lg overflow-hidden bg-zinc-950 transition-[border-color,box-shadow] duration-500 ${
                        phase === "revealed"
                          ? "cursor-pointer border border-white/25 shadow-[0_35px_90px_rgba(0,0,0,0.95),0_0_40px_rgba(255,255,255,0.08)]"
                          : "border border-white/12 shadow-[0_30px_80px_rgba(0,0,0,0.9)]"
                      }`}
                    >
                      {/* Soft specular reflection following cursor on desktop hover */}
                      {phase === "revealed" && (
                        <motion.div
                          aria-hidden="true"
                          style={{ background: sheenBackground }}
                          animate={{ opacity: isHoveringPoster ? 1 : 0 }}
                          transition={{ duration: 0.2 }}
                          className="pointer-events-none absolute inset-0 z-20"
                        />
                      )}
                      {/* Fetching State (only shown on the very first load before any poster exists) */}
                      {phase === "fetching" && !displayCard && (
                        <div className="absolute inset-0 overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex flex-col items-center justify-center">
                          {/* Soft ambient teal glow */}
                          <span className="absolute w-40 h-40 rounded-full bg-[#2dd4bf]/15 blur-3xl animate-pulse" />

                          {/* Diagonal light shimmer sweep */}
                          <motion.div
                            initial={{ x: "-120%" }}
                            animate={{ x: "180%" }}
                            transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
                            className="absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent pointer-events-none"
                          />

                          {/* Subtle tvtrac. watermark */}
                          <span className="relative text-2xl font-black tracking-tighter text-white/15 select-none">
                            tvtrac<span className="text-[#2dd4bf]/30">.</span>
                          </span>
                        </div>
                      )}

                      {/* Keep previous real poster in center while fetching next batch */}
                      {phase === "fetching" && displayCard && artwork && (
                        <img
                          src={`https://image.tmdb.org/t/p/w500${artwork}`}
                          alt={displayCard.title}
                          className="absolute inset-0 w-full h-full object-cover brightness-75 transition-[filter] duration-200"
                        />
                      )}

                      {/* Error State */}
                      {phase === "error" && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center bg-zinc-950">
                          <p className="text-xs text-zinc-300">{error}</p>
                        </div>
                      )}

                      {/* Pure Artwork Roulette Reel */}
                      {(phase === "shuffling" || phase === "revealed") && displayCard && (
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.div
                            key={`${displayCard.id}-${reelIndex}`}
                            initial={{ y: 28, scale: 0.93, opacity: 0 }}
                            animate={{ y: 0, scale: 1, opacity: 1 }}
                            exit={{ y: -28, scale: 1.04, opacity: 0 }}
                            transition={{
                              duration: phase === "shuffling" ? 0.14 : 0.28,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="absolute inset-0"
                          >
                            {artwork && (
                              <img
                                src={`https://image.tmdb.org/t/p/w500${artwork}`}
                                alt={displayCard.title}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </motion.div>
                        </AnimatePresence>
                      )}
                    </motion.div>
                  </div>

                  {/* Clean Info & Actions — below poster on mobile, right column on desktop */}
                  <div className="w-full md:flex-1 md:max-w-md min-h-[104px] md:min-h-0 flex flex-col items-center md:items-start text-center md:text-left">
                    {phase === "fetching" && (
                      <div className="flex flex-col items-center md:items-start gap-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[#2dd4bf]">
                          <Dices size={13} className="animate-spin" />
                          Shuffling {mediaType === "movie" ? "movies" : "shows"}...
                        </span>
                      </div>
                    )}

                    {phase === "shuffling" && displayCard && (
                      <div className="flex flex-col items-center md:items-start gap-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[#2dd4bf]">
                          <Dices size={13} className="animate-spin" />
                          Picking...
                        </span>
                        <p className="text-sm md:text-2xl font-bold text-zinc-200 truncate max-w-[240px] md:max-w-sm">
                          {displayCard.title}
                        </p>
                      </div>
                    )}

                    {phase === "error" && (
                      <button
                        type="button"
                        onClick={handlePick}
                        className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Dices size={14} />
                        <span>Roll Again</span>
                      </button>
                    )}

                    <AnimatePresence>
                      {phase === "revealed" && displayCard && (
                        <motion.div
                          initial={{ y: 12, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ delay: 0.06, duration: 0.25, ease: "easeOut" }}
                          className="w-full flex flex-col items-center md:items-start gap-3.5 md:gap-5"
                        >
                          <div className="w-full px-1 md:px-0">
                            <span className="hidden md:inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[#2dd4bf] mb-2">
                              Random Pick
                            </span>
                            <h2 className="text-lg md:text-3xl lg:text-4xl font-bold md:font-extrabold text-white leading-snug md:leading-tight line-clamp-2 tracking-tight">
                              {displayCard.title}
                            </h2>
                            <div className="flex items-center justify-center md:justify-start gap-2 mt-1 md:mt-2.5 text-xs md:text-sm text-zinc-400 font-medium flex-wrap">
                              {displayCard.year && <span>{displayCard.year}</span>}
                              {displayCard.year && displayCard.rating && (
                                <span className="text-zinc-600">·</span>
                              )}
                              {displayCard.rating && (
                                <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                                  <Star size={12} fill="currentColor" />
                                  {displayCard.rating.toFixed(1)}
                                </span>
                              )}
                              {displayCard.metaExtra && (
                                <>
                                  <span className="text-zinc-600">·</span>
                                  <span>{displayCard.metaExtra}</span>
                                </>
                              )}
                            </div>
                            {displayCard.genres?.length > 0 && (
                              <p className="mt-1 md:mt-1.5 text-[11px] md:text-xs font-medium text-zinc-400/90 tracking-wide">
                                {displayCard.genres.join(" · ")}
                              </p>
                            )}
                            {displayCard.overview && (
                              <p className="hidden md:block text-sm text-zinc-300/85 leading-relaxed line-clamp-4 mt-4">
                                {displayCard.overview}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-center md:justify-start gap-2.5 w-full md:pt-1">
                            <motion.button
                              type="button"
                              onClick={handlePick}
                              whileTap={{ scale: 0.94 }}
                              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Dices size={14} />
                              <span>Roll Again</span>
                            </motion.button>
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.94 }}
                              onClick={() => {
                                handleClose();
                                router.push(`/title/${displayCard.mediaType}/${displayCard.id}`);
                              }}
                              className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-[#2dd4bf] hover:bg-[#5eead4] text-zinc-950 text-xs font-bold transition-colors cursor-pointer"
                            >
                              <span>Let&apos;s Go</span>
                              <ArrowRight size={14} />
                            </motion.button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
