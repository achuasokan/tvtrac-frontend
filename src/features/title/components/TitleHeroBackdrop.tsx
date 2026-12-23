"use client";

import { Pause, Play, Plus } from "lucide-react";

interface TitleHeroBackdropProps {
  title: string;
  backdropPath: string | null;
  trailerKey?: string | null;
  showVideo: boolean;
  onToggleVideo: () => void;
  videoKey: number;
  isScrolled: boolean;
  onBack: () => void;
  onOpenLightbox: () => void;
  dominantColor: string | null;
  mediaType: string;
  isUnreleased: boolean;
  isFavorite: boolean;
  isTogglingFavorite: boolean;
  onToggleFavorite: () => void;
  isWatched: boolean;
  isTogglingWatched: boolean;
  onToggleWatched: () => void;
  onOpenAddToList: () => void;
}

export function TitleHeroBackdrop({
  title,
  backdropPath,
  trailerKey,
  showVideo,
  onToggleVideo,
  videoKey,
  isScrolled,
  onBack,
  onOpenLightbox,
  dominantColor,
  mediaType,
  isUnreleased,
  isFavorite,
  isTogglingFavorite,
  onToggleFavorite,
  isWatched,
  isTogglingWatched,
  onToggleWatched,
  onOpenAddToList,
}: TitleHeroBackdropProps) {
  return (
    <>
      {/* Sticky App Bar */}
      <div
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 flex items-center justify-between h-16 px-4 sm:px-6 ${
          isScrolled ? "backdrop-blur-md shadow-lg" : "bg-transparent pt-4"
        }`}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="group w-10 h-10 flex items-center justify-center rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900/90 hover:bg-zinc-850 text-zinc-400 hover:text-white border border-zinc-800/90 hover:border-[#2dd4bf]/50 hover:shadow-[0_0_15px_rgba(45,212,191,0.18)] active:scale-95 transition-all duration-200 cursor-pointer shrink-0 outline-none focus:outline-none focus:ring-0 backdrop-blur-md"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5 group-hover:-translate-x-0.5 transition-transform duration-200"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>

        <h1
          className={`flex-1 text-center font-bold text-lg px-4 truncate transition-opacity duration-300 ${
            isScrolled ? "opacity-100" : "opacity-0"
          }`}
        >
          {title}
        </h1>

        <div className="w-10 shrink-0" aria-hidden="true" />
      </div>

      {/* Hero Section */}
      <div className="relative w-full h-[50vh] sm:h-[60vh] overflow-hidden z-0">
        {trailerKey && showVideo && (
          <div
            className="absolute inset-0 z-0 pointer-events-none overflow-hidden animate-in fade-in duration-1000"
            style={{
              WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 50%, transparent 100%)",
              maskImage: "linear-gradient(to bottom, black 0%, black 50%, transparent 100%)",
            }}
          >
            <iframe
              key={videoKey}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 scale-[1.05] pointer-events-none max-w-none"
              style={{
                width: "max(100vw, 120vh)",
                height: "max(56.25vw, 67.5vh)",
                border: 0,
              }}
              src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&cc_load_policy=1&cc_lang_pref=zz&disablekb=1&showinfo=0&enablejsapi=1`}
              allow="autoplay; encrypted-media"
              tabIndex={-1}
              onLoad={(e) => {
                const win = e.currentTarget.contentWindow;
                if (!win) return;
                const msg = JSON.stringify({ event: "listening", id: videoKey });
                win.postMessage(msg, "*");
                setTimeout(() => win.postMessage(msg, "*"), 500);
                setTimeout(() => win.postMessage(msg, "*"), 1500);
                setTimeout(() => win.postMessage(msg, "*"), 3000);
              }}
            />
          </div>
        )}

        <div
          className={`absolute inset-0 z-10 transition-opacity duration-1000 ${
            showVideo ? "opacity-0" : "opacity-100"
          }`}
          style={{
            WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 50%, transparent 100%)",
            maskImage: "linear-gradient(to bottom, black 0%, black 50%, transparent 100%)",
          }}
        >
          {backdropPath ? (
            <img
              src={`https://image.tmdb.org/t/p/w1280${backdropPath}`}
              alt={title}
              className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
              onClick={onOpenLightbox}
            />
          ) : (
            <div className="w-full h-full bg-zinc-900/50" />
          )}
        </div>

        {trailerKey && (
          <div className="absolute inset-0 z-25 flex items-center justify-center pointer-events-none">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleVideo();
              }}
              title={showVideo ? "Pause Trailer" : "Play Trailer"}
              className={`pointer-events-auto w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center rounded-full border backdrop-blur-md transition-all duration-300 shadow-[0_0_30px_rgba(0,0,0,0.6)] hover:scale-110 group cursor-pointer ${
                showVideo
                  ? "bg-black/40 opacity-40 hover:opacity-100 hover:bg-black/75 border-white/20 text-white"
                  : "bg-black/50 hover:bg-black/75 border-white/30 text-white"
              }`}
            >
              {showVideo ? (
                <Pause className="w-6 h-6 sm:w-7 sm:h-7 fill-white text-white group-hover:scale-110 transition-transform" />
              ) : (
                <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-white text-white translate-x-0.5 group-hover:scale-110 transition-transform" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* Floating Actions over cover photo */}
      <div className="absolute top-0 left-0 right-0 w-full h-[50vh] sm:h-[60vh] max-w-4xl mx-auto pointer-events-none z-30">
        <div className="absolute top-20 right-4 sm:top-auto sm:bottom-16 sm:right-4 pointer-events-auto flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFavorite();
            }}
            disabled={isTogglingFavorite}
            className={`w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-full transition-all duration-300 shadow-2xl hover:scale-110 group backdrop-blur-md cursor-pointer ${
              isFavorite
                ? "bg-red-500/30 border border-red-500/50 hover:bg-red-500/40"
                : "bg-black/60 border border-white/20 hover:bg-black/80 hover:border-white/40"
            }`}
            onMouseEnter={(e) => {
              if (dominantColor) e.currentTarget.style.boxShadow = `0 0 25px ${dominantColor}`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = "";
            }}
          >
            {isTogglingFavorite ? (
              <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : isFavorite ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6 text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            )}
          </button>

          {mediaType === "movie" && !isUnreleased && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleWatched();
              }}
              disabled={isTogglingWatched}
              className={`w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-full transition-all duration-300 shadow-2xl hover:scale-110 group backdrop-blur-md cursor-pointer ${
                isWatched
                  ? "bg-green-500/30 border border-green-500/50 hover:bg-green-500/40"
                  : "bg-black/60 border border-white/20 hover:bg-black/80 hover:border-white/40"
              }`}
              title={isWatched ? "Mark as unwatched" : "Mark as watched"}
              onMouseEnter={(e) => {
                if (dominantColor) e.currentTarget.style.boxShadow = `0 0 25px ${dominantColor}`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = "";
              }}
            >
              {isTogglingWatched ? (
                <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin text-white" />
              ) : isWatched ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6 text-green-400 drop-shadow-md" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6 text-white transition-colors drop-shadow-md" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenAddToList();
            }}
            className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-full bg-black/60 border border-white/20 hover:bg-black/80 hover:border-white/40 transition-all duration-300 shadow-2xl hover:scale-110 group backdrop-blur-md cursor-pointer"
            title="Add to List"
            aria-label="Add to List"
            onMouseEnter={(e) => {
              if (dominantColor) e.currentTarget.style.boxShadow = `0 0 25px ${dominantColor}`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = "";
            }}
          >
            <Plus className="h-5 w-5 sm:h-6 sm:w-6 text-white group-hover:text-[#2dd4bf] transition-colors drop-shadow-md" />
          </button>
        </div>
      </div>
    </>
  );
}
