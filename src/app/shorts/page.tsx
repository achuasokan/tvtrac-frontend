"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { AddToListModal } from "@/features/lists/components/AddToListModal";
import { ShortsTrailerSlide } from "@/features/shorts/components/ShortsTrailerSlide";
import { useShortsFeed } from "@/features/shorts/hooks/useShortsFeed";

/**
 * Vertical trailer Shorts feed page composing the feed hook, snap-scroll trailer slides,
 * desktop up/down navigation chevrons, and the Add to List modal.
 */
export default function ShortsPage() {
  const router = useRouter();
  const {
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
    isTogglingWatchlist,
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
  } = useShortsFeed();

  if (isLoading) {
    return (
      <div className="h-[100dvh] w-full bg-black flex flex-col items-center justify-center gap-4 text-white">
        <div className="relative">
          <div className="w-16 h-16 rounded-full border-4 border-zinc-800 border-t-[#2dd4bf] animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-[#2dd4bf] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (trailers.length === 0) {
    return (
      <div className="h-[100dvh] w-full bg-black flex flex-col items-center justify-center gap-4 text-white px-4 text-center">
        <p className="text-lg font-bold">No trailers available right now.</p>
        <button
          onClick={() => router.push("/discover")}
          className="px-5 py-2.5 rounded-full bg-[#2dd4bf] text-black font-bold text-sm hover:brightness-110 transition-all cursor-pointer"
        >
          Back to Discover
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-[100dvh] w-full bg-black overflow-hidden font-sans select-none flex items-center justify-center">
      {currentItem?.backdrop_path && (
        <div
          className="absolute inset-0 bg-cover bg-center filter blur-3xl opacity-30 scale-125 pointer-events-none transition-all duration-700 hidden sm:block"
          style={{
            backgroundImage: `url(https://image.tmdb.org/t/p/w1280${currentItem.backdrop_path})`,
          }}
        />
      )}

      <div
        style={
          isLandscape
            ? {
                width: "100dvh",
                height: "100vw",
                transform: "rotate(90deg)",
              }
            : undefined
        }
        className={
          isLandscape
            ? "fixed z-[60] shrink-0 bg-black overflow-hidden flex flex-col justify-between transition-all duration-300"
            : "relative w-full h-full sm:w-[540px] md:w-[620px] lg:w-[700px] xl:w-[760px] 2xl:w-[820px] sm:h-full sm:max-h-none sm:rounded-none sm:border-x sm:border-white/10 sm:shadow-[0_0_100px_rgba(0,0,0,0.95)] bg-black overflow-hidden flex flex-col justify-between transition-all duration-300"
        }
      >
        {!isLandscape && (
          <div className="absolute top-3.5 sm:top-5 left-3.5 sm:left-5 z-50 pointer-events-auto">
            <button
              type="button"
              onClick={handleBack}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center shrink-0 transition-all active:scale-90 cursor-pointer shadow-[0_4px_24px_rgba(0,0,0,0.8)] border border-white/15 backdrop-blur-xl"
              title="Go Back (Esc)"
              aria-label="Go Back"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
          </div>
        )}

        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="h-full w-full overflow-y-scroll snap-y snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
        >
          {trailers.map((item, index) => {
            const isActive = index === activeIndex;
            const shouldPreload = isActive || index === activeIndex + 1;
            return (
              <ShortsTrailerSlide
                key={`${item.media_type}-${item.id}-${index}`}
                item={item}
                index={index}
                isActive={isActive}
                shouldPreload={shouldPreload}
                isLandscape={isLandscape}
                isPlaying={isPlaying}
                isMuted={isMuted}
                isAdded={isAdded}
                isTogglingWatchlist={isTogglingWatchlist}
                showHeartAnim={showHeartAnim}
                hasFailed={Boolean(failedTrailers[index])}
                isIframePlaying={Boolean(playingTrailers[index])}
                onCardTap={handleCardTap}
                onIframeLoad={handleIframeLoad}
                onNextTrailer={() => scrollToIndex(index + 1)}
                onOpenDetails={() => router.push(`/title/${item.media_type}/${item.id}`)}
                onToggleWatchlist={handleToggleWatchlist}
                onOpenAddToList={() => {
                  setIsLandscape(false);
                  setIsAddToListModalOpen(true);
                }}
                onToggleMute={toggleMute}
                onToggleLandscape={() => setIsLandscape((prev) => !prev)}
              />
            );
          })}
        </div>
      </div>

      <div className="hidden sm:flex flex-col gap-3 ml-4 lg:ml-6 z-40">
        <button
          onClick={() => scrollToIndex(activeIndex - 1)}
          disabled={activeIndex === 0}
          className="w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-black/50 hover:bg-black/75 disabled:opacity-25 disabled:pointer-events-none text-white border-0 flex items-center justify-center transition-all cursor-pointer shadow-xl backdrop-blur-xl active:scale-95"
          title="Previous Trailer (Up Arrow / K)"
        >
          <ChevronUp className="w-5 h-5 lg:w-6 lg:h-6" />
        </button>
        <button
          onClick={() => scrollToIndex(activeIndex + 1)}
          disabled={activeIndex === trailers.length - 1}
          className="w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-black/50 hover:bg-black/75 disabled:opacity-25 disabled:pointer-events-none text-white border-0 flex items-center justify-center transition-all cursor-pointer shadow-xl backdrop-blur-xl active:scale-95"
          title="Next Trailer (Down Arrow / J)"
        >
          <ChevronDown className="w-5 h-5 lg:w-6 lg:h-6" />
        </button>
      </div>

      {currentItem && (
        <AddToListModal
          isOpen={isAddToListModalOpen}
          onClose={() => setIsAddToListModalOpen(false)}
          tmdbId={currentItem.id.toString()}
          mediaType={currentItem.media_type}
        />
      )}
    </div>
  );
}
