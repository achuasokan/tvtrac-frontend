"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Bookmark,
  FolderPlus,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { TrailerItem } from "../types";

interface ShortsTrailerSlideProps {
  item: TrailerItem;
  index: number;
  isActive: boolean;
  shouldPreload: boolean;
  isLandscape: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  isAdded: boolean;
  isTogglingWatchlist: boolean;
  showHeartAnim: boolean;
  hasFailed: boolean;
  isIframePlaying: boolean;
  onCardTap: () => void;
  onIframeLoad: (index: number) => void;
  onNextTrailer: () => void;
  onOpenDetails: () => void;
  onToggleWatchlist: (e?: React.MouseEvent) => void;
  onOpenAddToList: () => void;
  onToggleMute: (e?: React.MouseEvent) => void;
  onToggleLandscape: () => void;
}

/**
 * Renders a single vertical snap-scroll slide inside the Shorts feed: YouTube trailer embed
 * (with geo-block fallback), tap/double-tap overlays, metadata footer, and glassmorphic action rail.
 */
export function ShortsTrailerSlide({
  item,
  index,
  isActive,
  shouldPreload,
  isLandscape,
  isPlaying,
  isMuted,
  isAdded,
  isTogglingWatchlist,
  showHeartAnim,
  hasFailed,
  isIframePlaying,
  onCardTap,
  onIframeLoad,
  onNextTrailer,
  onOpenDetails,
  onToggleWatchlist,
  onOpenAddToList,
  onToggleMute,
  onToggleLandscape,
}: ShortsTrailerSlideProps) {
  const itemYear = item.release_date ? new Date(item.release_date).getFullYear() : null;

  return (
    <div className="h-full w-full snap-start relative bg-black overflow-hidden">
      <div className="absolute inset-0 w-full h-full bg-black flex items-center justify-center overflow-hidden">
        {hasFailed ? (
          <div className="relative w-full h-full flex flex-col items-center justify-center bg-zinc-950 px-6 text-center z-20">
            {item.backdrop_path && (
              <img
                src={`https://image.tmdb.org/t/p/w1280${item.backdrop_path}`}
                alt={item.title}
                className="absolute inset-0 w-full h-full object-cover opacity-20 filter blur-sm"
              />
            )}
            <div className="relative z-10 flex flex-col items-center max-w-xs">
              <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400 mb-3 backdrop-blur-md shadow-lg">
                <AlertCircle className="w-6 h-6 text-amber-400" />
              </div>
              <h4 className="text-sm font-bold text-white mb-1">Trailer Restricted in Your Region</h4>
              <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
                The studio has geo-blocked this YouTube embed in your country.
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={onNextTrailer}
                  className="px-4 py-2 rounded-full bg-white text-black text-xs font-bold hover:bg-zinc-200 transition-all cursor-pointer shadow-lg active:scale-95"
                >
                  Next Trailer ↓
                </button>
                <a
                  href={`https://www.youtube.com/watch?v=${item.trailer_key}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold transition-all active:scale-95"
                >
                  Open on YouTube ↗
                </a>
              </div>
            </div>
          </div>
        ) : shouldPreload ? (
          <>
            {!isIframePlaying && (
              <div className="absolute inset-0 w-full h-full flex items-center justify-center bg-zinc-950 z-0 pointer-events-none">
                {item.backdrop_path ? (
                  <img
                    src={`https://image.tmdb.org/t/p/w1280${item.backdrop_path}`}
                    alt={item.title}
                    className="w-full h-full object-cover opacity-45"
                    loading="eager"
                  />
                ) : null}
                {isActive && (
                  <div className="absolute w-9 h-9 rounded-full border-2 border-white/20 border-t-[#2dd4bf] animate-spin" />
                )}
              </div>
            )}
            <iframe
              id={`trailer-iframe-${index}`}
              src={`https://www.youtube-nocookie.com/embed/${item.trailer_key}?autoplay=${
                index === 0 ? 1 : 0
              }&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1&loop=1&playlist=${
                item.trailer_key
              }&enablejsapi=1&iv_load_policy=3&disablekb=1&fs=0${
                typeof window !== "undefined"
                  ? `&origin=${encodeURIComponent(window.location.origin)}`
                  : ""
              }`}
              title={item.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              onLoad={() => onIframeLoad(index)}
              className={`relative z-[1] border-0 pointer-events-none transition-opacity duration-300 shrink-0 w-full h-[calc(100%+140px)] ${
                isLandscape ? "" : "-mt-[70px]"
              } ${isActive && isIframePlaying ? "opacity-100" : "opacity-0"}`}
            />
          </>
        ) : (
          <div className="relative w-full h-full flex items-center justify-center bg-zinc-950">
            {item.backdrop_path ? (
              <img
                src={`https://image.tmdb.org/t/p/w1280${item.backdrop_path}`}
                alt={item.title}
                className="w-full h-full object-cover opacity-50"
                loading="lazy"
              />
            ) : null}
          </div>
        )}

        {!isLandscape && (
          <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-black via-black/95 to-transparent pointer-events-none z-10" />
        )}

        <div
          onClick={onCardTap}
          className="absolute inset-0 z-10 cursor-pointer flex items-center justify-center"
        >
          <AnimatePresence>
            {!isPlaying && isActive && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black/60 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-2xl pointer-events-none"
              >
                <Play className="w-8 h-8 sm:w-10 sm:h-10 text-white fill-white ml-1" />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {showHeartAnim && isActive && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1.4, opacity: 1 }}
                exit={{ scale: 1.8, opacity: 0 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
              >
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#2dd4bf]/20 backdrop-blur-md border border-[#2dd4bf]/60 flex items-center justify-center shadow-[0_0_40px_rgba(45,212,191,0.6)]">
                  <Bookmark className="w-10 h-10 sm:w-12 sm:h-12 text-[#2dd4bf] fill-[#2dd4bf]" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {!isLandscape && (
        <div className="absolute inset-x-0 bottom-0 h-48 sm:h-56 bg-gradient-to-t from-black via-black/85 to-transparent pointer-events-none z-20" />
      )}

      <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6 right-20 sm:right-24 z-30 flex flex-col gap-1 sm:gap-1.5 pointer-events-none">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight leading-tight drop-shadow-lg line-clamp-1">
          {item.title}
        </h1>

        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-zinc-300">
          {itemYear && <span>{itemYear}</span>}
          {item.vote_average ? (
            <>
              <span>•</span>
              <span className="text-[#2dd4bf] flex items-center gap-0.5">
                ★ {item.vote_average.toFixed(1)}
              </span>
            </>
          ) : null}
          <span>•</span>
          <span className="capitalize">{item.media_type === "tv" ? "TV Show" : "Movie"}</span>
        </div>
      </div>

      <div
        className={`absolute z-30 flex flex-col items-center pointer-events-auto ${
          isLandscape
            ? "right-3 bottom-3 gap-1.5"
            : "right-3.5 sm:right-5 bottom-4 sm:bottom-6 gap-3 sm:gap-4"
        }`}
      >
        {item.poster_path ? (
          <button
            onClick={onOpenDetails}
            className={`rounded-lg sm:rounded-xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.6)] cursor-pointer hover:scale-105 active:scale-95 transition-all bg-zinc-900 border-0 ${
              isLandscape ? "w-8 h-11" : "w-10 h-14 sm:w-11 sm:h-16"
            }`}
            title="View Details"
          >
            <img
              src={`https://image.tmdb.org/t/p/w200${item.poster_path}`}
              alt={item.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </button>
        ) : null}

        <button
          onClick={onToggleWatchlist}
          disabled={isTogglingWatchlist}
          className="group relative flex flex-col items-center justify-center w-11 h-11 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-xl transition-all duration-200 active:scale-90 cursor-pointer shadow-[0_4px_20px_rgba(0,0,0,0.6)] border-0 text-white"
          title={isAdded ? "Remove from Watchlist" : "Add to Watchlist"}
        >
          <Bookmark
            className={`w-4 h-4 shrink-0 transition-colors ${
              isAdded ? "text-green-400 fill-green-400" : "text-white"
            }`}
          />
          <span className="text-[9px] font-bold text-zinc-300 group-hover:text-white transition-colors mt-0.5 leading-none">
            {isAdded ? "Saved" : "Watchlist"}
          </span>
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpenAddToList();
          }}
          className="group relative flex flex-col items-center justify-center w-11 h-11 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-xl transition-all duration-200 active:scale-90 cursor-pointer shadow-[0_4px_20px_rgba(0,0,0,0.6)] border-0 text-white"
          title="Add to Custom List"
        >
          <FolderPlus className="w-4 h-4 text-white group-hover:text-[#2dd4bf] transition-colors shrink-0" />
          <span className="text-[9px] font-bold text-zinc-300 group-hover:text-white transition-colors mt-0.5 leading-none">
            List
          </span>
        </button>

        <button
          onClick={onToggleMute}
          className="group flex flex-col items-center justify-center w-11 h-11 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-xl text-white transition-all duration-200 active:scale-90 cursor-pointer shadow-[0_4px_20px_rgba(0,0,0,0.6)] border-0"
          title={isMuted ? "Unmute Audio (M)" : "Mute Audio (M)"}
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors shrink-0" />
          ) : (
            <Volume2 className="w-4 h-4 text-white transition-colors shrink-0" />
          )}
          <span className="text-[9px] font-bold text-zinc-300 group-hover:text-white transition-colors mt-0.5 leading-none">
            Audio
          </span>
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleLandscape();
          }}
          className="group flex flex-col items-center justify-center w-11 h-11 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-xl text-white transition-all duration-200 active:scale-90 cursor-pointer shadow-[0_4px_20px_rgba(0,0,0,0.6)] border-0"
          title={isLandscape ? "Exit Landscape (Esc)" : "Rotate to Landscape"}
        >
          {isLandscape ? (
            <RotateCcw className="w-4 h-4 text-[#2dd4bf] transition-colors shrink-0" />
          ) : (
            <RotateCw className="w-4 h-4 text-white group-hover:text-[#2dd4bf] transition-colors shrink-0" />
          )}
          <span className="text-[9px] font-bold text-zinc-300 group-hover:text-white transition-colors mt-0.5 leading-none">
            {isLandscape ? "Exit" : "Rotate"}
          </span>
        </button>
      </div>
    </div>
  );
}
