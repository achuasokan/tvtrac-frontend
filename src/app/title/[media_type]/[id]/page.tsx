"use client";

import { useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import ReactPlayer from "react-player/lazy";
import { Ticket } from "lucide-react";
import { AddToListModal } from "@/features/lists/components/AddToListModal";
import { SeasonItem } from "@/features/title/components/SeasonItem";
import { TitleAboutTab } from "@/features/title/components/TitleAboutTab";
import { TitleCastTab } from "@/features/title/components/TitleCastTab";
import { TitleHeroBackdrop } from "@/features/title/components/TitleHeroBackdrop";
import { ImageLightboxModal, ProviderRedirectModal } from "@/features/title/components/TitleModals";
import { TitleMoreTab } from "@/features/title/components/TitleMoreTab";
import { TitleTrailersTab } from "@/features/title/components/TitleTrailersTab";
import { TvNextUpBingeBar } from "@/features/title/components/TvNextUpBingeBar";
import { useTitleDetailsPage } from "@/features/title/hooks/useTitleDetailsPage";
import { computeTitleReleaseState } from "@/features/title/utils/titleHelpers";

const PostWatchMovieReactionDrawer = dynamic(
  () =>
    import("@/features/discussions/components/PostWatchMovieReactionDrawer").then(
      (mod) => mod.PostWatchMovieReactionDrawer
    ),
  { ssr: false }
);

type TitleTab = "about" | "episodes" | "cast" | "trailers" | "soundtrack";

function TitleDetailsLoadingSkeleton() {
  return (
    <div className="flex-1 flex flex-col relative min-h-screen bg-[#050505] animate-pulse pb-24 font-sans">
      <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between h-16 px-4 sm:px-6 pt-4">
        <div className="w-10 h-10 bg-zinc-900 rounded-full" />
        <div className="w-10 h-10 bg-zinc-900 rounded-full" />
      </div>

      <div className="relative w-full h-[50vh] sm:h-[60vh] bg-zinc-900">
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/60 to-transparent" />
      </div>

      <div className="max-w-4xl mx-auto px-4 -mt-32 sm:-mt-48 relative z-10 w-full flex flex-col items-center gap-6 sm:gap-10">
        <div className="flex flex-col items-center text-center pt-4 sm:pt-16 w-full px-2 sm:px-24">
          <div className="w-3/4 sm:w-1/2 h-10 sm:h-14 bg-zinc-800/80 rounded-lg mb-4" />
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-5 bg-zinc-800/80 rounded" />
            <div className="w-12 h-5 bg-zinc-800/80 rounded" />
            <div className="w-16 h-5 bg-zinc-800/80 rounded" />
          </div>
        </div>

        <div className="w-full flex gap-4 px-2 sm:px-0">
          <div className="w-20 h-10 bg-zinc-800/80 rounded" />
          <div className="w-20 h-10 bg-zinc-800/80 rounded" />
          <div className="w-20 h-10 bg-zinc-800/80 rounded" />
        </div>

        <div className="w-full flex flex-col gap-4 mt-8">
          <div className="w-full h-4 bg-zinc-800/60 rounded" />
          <div className="w-[90%] h-4 bg-zinc-800/60 rounded" />
          <div className="w-[80%] h-4 bg-zinc-800/60 rounded" />
          <div className="w-[85%] h-4 bg-zinc-800/60 rounded" />
        </div>
      </div>
    </div>
  );
}

/**
 * Movie and TV show details page composing backdrop hero, release metadata,
 * sticky progress/tabs bar, tab panels, persistent soundtrack player, and modals.
 */
export default function TitleDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();

  const mediaType = params.media_type as string;
  const id = params.id as string;

  const initialTab = (searchParams.get("tab") as TitleTab) || "about";
  const [activeTab, setActiveTab] = useState<TitleTab>(initialTab);
  const [isAddToListModalOpen, setIsAddToListModalOpen] = useState(false);
  const [pendingRedirectLink, setPendingRedirectLink] = useState<string | null>(null);
  const [pendingProviderName, setPendingProviderName] = useState<string | null>(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [logoLoadFailed, setLogoLoadFailed] = useState(false);
  const playerRef = useRef<any>(null);

  const {
    user,
    isAuthLoading,
    details,
    isLoading,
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
  } = useTitleDetailsPage(mediaType, id);

  const handleTabChange = (tab: TitleTab) => {
    setActiveTab(tab);
    router.replace(`/title/${mediaType}/${id}?tab=${tab}`, { scroll: false });
  };

  if (isAuthLoading || !user || isLoading) {
    return <TitleDetailsLoadingSkeleton />;
  }

  if (errorStatus === 404) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen bg-[#050505] text-white">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-16 w-16 text-zinc-600 mb-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <h2 className="text-2xl font-bold mb-2">Title Not Found</h2>
        <p className="text-zinc-500 mb-8">This movie or TV show doesn&apos;t seem to exist.</p>
        <button
          onClick={() => router.push("/discover")}
          className="px-6 py-3 bg-white text-black font-bold rounded-xl hover:bg-zinc-200 transition-colors shadow-lg"
        >
          Browse Library
        </button>
      </div>
    );
  }

  if (errorStatus === 500 || !details) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen bg-[#050505] text-white px-4">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-16 w-16 text-red-500 mb-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
        <h2 className="text-2xl font-bold mb-2 text-center">Connection Failed</h2>
        <p className="text-zinc-400 mb-8 max-w-sm text-center">
          TMDB servers are currently overloaded. Please try again in a moment.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-3 bg-white text-black font-bold rounded-xl hover:bg-zinc-200 transition-colors shadow-lg"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const { title, releaseYear, duration, isUnreleased, isInTheaters, formattedReleaseDate, allImages } =
    computeTitleReleaseState(details, mediaType);

  const hasYoutubeVideos = Boolean(details.videos?.results?.some((v: any) => v.site === "YouTube"));

  const totalEpisodes = details.number_of_episodes || 0;
  const regularWatchedCount = Math.min(
    watchedEpisodes.filter((e) => e.season > 0).length,
    totalEpisodes
  );
  const specialsWatchedCount = watchedEpisodes.filter((e) => e.season === 0).length;
  const exactProgressPercentage =
    totalEpisodes > 0 ? Math.min(100, (regularWatchedCount / totalEpisodes) * 100) : 0;
  const displayProgressPercentage = Math.floor(exactProgressPercentage);
  const isSeriesComplete = regularWatchedCount >= totalEpisodes && totalEpisodes > 0;
  const progressBarColor = isSeriesComplete ? "#22c55e" : dominantColor || "#ffffff";

  const tabButtonClass = (tab: TitleTab) =>
    `py-2 px-1 sm:py-3 sm:px-6 font-bold text-[9px] xs:text-[10px] sm:text-sm tracking-wide uppercase transition-colors whitespace-nowrap cursor-pointer flex-1 sm:flex-none text-center ${
      activeTab === tab
        ? "text-white border-b-2"
        : "text-zinc-500 hover:text-zinc-300 border-b-2 border-transparent"
    }`;

  const tabButtonStyle = (tab: TitleTab) =>
    activeTab === tab
      ? {
          borderColor: dominantColor || "#ffffff",
          textShadow: dominantColor ? `0 0 12px ${dominantColor}` : undefined,
        }
      : {};

  return (
    <main
      className="flex-1 flex flex-col relative min-h-screen text-white pb-24 font-sans"
      style={{ backgroundColor: "#0A0A0C" }}
    >
      {dominantColor && (
        <div
          className="absolute top-[30vh] left-0 right-0 h-[80vh] pointer-events-none opacity-30 transition-opacity duration-1000 z-0"
          style={{
            background: `radial-gradient(100% 50% at 50% 50%, ${dominantColor} 0%, transparent 100%)`,
          }}
        />
      )}

      <TitleHeroBackdrop
        title={title}
        backdropPath={details.backdrop_path || null}
        trailerKey={trailer?.key || null}
        showVideo={showVideo}
        onToggleVideo={() => setShowVideo((prev) => !prev)}
        videoKey={videoKey}
        isScrolled={isScrolled}
        onBack={() => router.back()}
        onOpenLightbox={() => {
          if (allImages.length > 0) {
            setCurrentImageIndex(0);
            setIsLightboxOpen(true);
          }
        }}
        dominantColor={dominantColor}
        mediaType={mediaType}
        isUnreleased={isUnreleased}
        isFavorite={isFavorite}
        isTogglingFavorite={isTogglingFavorite}
        onToggleFavorite={handleToggleFavorite}
        isWatched={isWatched}
        isTogglingWatched={isTogglingWatched}
        onToggleWatched={handleToggleWatched}
        onOpenAddToList={() => setIsAddToListModalOpen(true)}
      />

      <div className="max-w-4xl mx-auto px-4 -mt-32 sm:-mt-48 relative z-10 w-full flex flex-col items-center gap-6 sm:gap-10">
        <div className="flex flex-col items-center text-center pt-4 sm:pt-16 w-full sm:px-24">
          {titleLogo && !logoLoadFailed ? (
            <div className="mb-2.5 sm:mb-3 flex justify-center items-center max-w-full">
              <img
                src={`https://image.tmdb.org/t/p/w500${titleLogo.file_path}`}
                alt={title}
                onError={() => setLogoLoadFailed(true)}
                className="max-h-28 sm:max-h-28 md:max-h-32 max-w-[280px] sm:max-w-[340px] md:max-w-[420px] w-auto h-auto object-contain drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)] select-none pointer-events-none"
              />
              <h1 className="sr-only">{title}</h1>
            </div>
          ) : (
            <h1
              className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-2 transition-all duration-1000"
              style={{
                textShadow: dominantColor
                  ? `0 2px 15px ${dominantColor}, 0 0 30px ${dominantColor}80`
                  : undefined,
              }}
            >
              {title}
            </h1>
          )}

          <div className="flex items-center justify-center flex-wrap gap-4 text-sm text-zinc-400 mt-2 font-medium">
            <span>{releaseYear}</span>
            <span>{duration}</span>
            {details.status && (
              <span className="px-2 py-0.5 rounded-full bg-zinc-800/50 border border-zinc-700 text-xs text-zinc-300">
                {details.status === "Returning Series" ? "Ongoing" : details.status}
              </span>
            )}
          </div>

          {isInTheaters && (
            <a
              href={`https://www.google.com/search?q=${encodeURIComponent(`${title} movie showtimes near me`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 mb-1 flex items-center gap-2 w-fit mx-auto px-3 sm:px-5 py-2 sm:py-2.5 rounded-full backdrop-blur-md transition-all duration-300 cursor-pointer group hover:-translate-y-0.5"
              style={{
                backgroundColor: dominantColor ? `${dominantColor}20` : "rgba(255,255,255,0.05)",
                border: `1px solid ${dominantColor ? `${dominantColor}50` : "rgba(255,255,255,0.2)"}`,
                boxShadow: dominantColor ? `0 4px 20px ${dominantColor}20` : undefined,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = dominantColor
                  ? `${dominantColor}40`
                  : "rgba(255,255,255,0.1)";
                e.currentTarget.style.borderColor = dominantColor || "rgba(255,255,255,0.4)";
                if (dominantColor) e.currentTarget.style.boxShadow = `0 4px 25px ${dominantColor}40`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = dominantColor
                  ? `${dominantColor}20`
                  : "rgba(255,255,255,0.05)";
                e.currentTarget.style.borderColor = dominantColor
                  ? `${dominantColor}50`
                  : "rgba(255,255,255,0.2)";
                if (dominantColor) e.currentTarget.style.boxShadow = `0 4px 20px ${dominantColor}20`;
              }}
            >
              <Ticket
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 group-hover:rotate-12 transition-transform"
                style={{ color: dominantColor || "#fff" }}
              />
              <span className="font-extrabold text-xs sm:text-sm tracking-tight text-white drop-shadow-md whitespace-nowrap">
                Find Tickets
              </span>
              {formattedReleaseDate && (
                <span
                  className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest pl-2 sm:pl-3 border-l whitespace-nowrap text-zinc-300"
                  style={{
                    borderColor: dominantColor ? `${dominantColor}40` : "rgba(255,255,255,0.2)",
                  }}
                >
                  {formattedReleaseDate}
                </span>
              )}
            </a>
          )}

          <div className={isInTheaters ? "h-2" : "h-8"} />

          <div className="sticky top-16 z-40 w-[calc(100%+2rem)] -mx-4 sm:w-full sm:mx-0 mb-8 flex flex-col">
            {mediaType === "tv" && user && totalEpisodes > 0 && watchedEpisodes.length > 0 && (
              <div className="w-full h-[2px] bg-white/10 relative shrink-0">
                <div
                  className="absolute top-0 left-0 h-full transition-all duration-1000 ease-out"
                  style={{
                    width: `${exactProgressPercentage}%`,
                    backgroundColor: progressBarColor,
                    boxShadow: `0 0 10px ${progressBarColor}80`,
                  }}
                />
              </div>
            )}

            <div
              className={`pt-2 flex justify-between sm:justify-center border-b border-transparent w-full px-1 sm:px-4 transition-all duration-500 ${
                isScrolled ? "backdrop-blur-xl" : ""
              }`}
            >
              <button
                className={tabButtonClass("about")}
                style={tabButtonStyle("about")}
                onClick={() => handleTabChange("about")}
              >
                About
              </button>
              {mediaType === "tv" && (
                <button
                  className={tabButtonClass("episodes")}
                  style={tabButtonStyle("episodes")}
                  onClick={() => handleTabChange("episodes")}
                >
                  Episodes
                </button>
              )}
              <button
                className={tabButtonClass("cast")}
                style={tabButtonStyle("cast")}
                onClick={() => handleTabChange("cast")}
              >
                Cast & Crew
              </button>
              {hasYoutubeVideos && (
                <button
                  className={tabButtonClass("trailers")}
                  style={tabButtonStyle("trailers")}
                  onClick={() => handleTabChange("trailers")}
                >
                  Trailers
                </button>
              )}
              <button
                className={tabButtonClass("soundtrack")}
                style={tabButtonStyle("soundtrack")}
                onClick={() => handleTabChange("soundtrack")}
              >
                More
              </button>
            </div>
          </div>

          <div className="w-full">
            {activeTab === "about" && (
              <TitleAboutTab
                id={id}
                mediaType={mediaType}
                title={title}
                details={details}
                dominantColor={dominantColor}
                userCountry={userCountry}
                user={user}
                isWatched={isWatched}
                onToggleWatched={handleToggleWatched}
                movieCast={movieCast}
                onSelectProvider={(link, providerName) => {
                  setPendingRedirectLink(link);
                  setPendingProviderName(providerName);
                }}
                watchedEpisodes={watchedEpisodes}
                setWatchedEpisodes={setWatchedEpisodes}
              />
            )}

            {activeTab === "episodes" && mediaType === "tv" && (
              <div className="animate-in fade-in duration-300 flex flex-col">
                {user && totalEpisodes > 0 && (
                  <div className="mb-6 flex w-full justify-between items-center px-2">
                    <div className="flex flex-col">
                      <span className="text-zinc-200 font-bold tracking-widest uppercase text-[10px] sm:text-xs">
                        Overall Progress
                      </span>
                      <span className="text-zinc-500 text-[10px] sm:text-xs mt-0.5 font-medium">
                        {regularWatchedCount} out of {totalEpisodes} episodes
                        {specialsWatchedCount > 0 && (
                          <span className="text-zinc-400 ml-1.5 font-normal">
                            (+{specialsWatchedCount} {specialsWatchedCount === 1 ? "special" : "specials"})
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="text-2xl font-black transition-colors duration-1000"
                        style={{
                          color: dominantColor || "#ffffff",
                          filter: `drop-shadow(0 0 10px ${dominantColor || "#ffffff"}80)`,
                        }}
                      >
                        {displayProgressPercentage}%
                      </span>
                      {isSeriesComplete && (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5 sm:h-6 sm:w-6 text-green-400 drop-shadow-[0_0_10px_rgba(34,197,94,0.5)] animate-in zoom-in duration-300"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                  </div>
                )}

                <TvNextUpBingeBar
                  tvId={id}
                  details={details}
                  watchedEpisodes={watchedEpisodes}
                  setWatchedEpisodes={setWatchedEpisodes}
                  user={user}
                  dominantColor={dominantColor}
                />

                {details.seasons
                  ?.filter((s: any) => s.season_number > 0)
                  .map((season: any) => (
                    <SeasonItem
                      key={season.id}
                      tvId={id}
                      season={season}
                      watchedEpisodes={watchedEpisodes}
                      setWatchedEpisodes={setWatchedEpisodes}
                      ignorePrompt={ignorePrompt}
                      setIgnorePrompt={setIgnorePrompt}
                      user={user}
                      episodeRuntime={details?.episode_run_time?.[0] || 0}
                    />
                  ))}

                {details.seasons
                  ?.filter((s: any) => s.season_number === 0)
                  .map((season: any) => (
                    <SeasonItem
                      key={season.id}
                      tvId={id}
                      season={season}
                      watchedEpisodes={watchedEpisodes}
                      setWatchedEpisodes={setWatchedEpisodes}
                      ignorePrompt={ignorePrompt}
                      setIgnorePrompt={setIgnorePrompt}
                      user={user}
                      episodeRuntime={details?.episode_run_time?.[0] || 0}
                    />
                  ))}
              </div>
            )}

            {activeTab === "cast" && <TitleCastTab credits={details.credits} />}

            {activeTab === "trailers" && <TitleTrailersTab videos={details.videos?.results || []} />}

            {activeTab === "soundtrack" && (
              <TitleMoreTab
                mediaType={mediaType}
                details={details}
                dominantColor={dominantColor}
                mainComposer={mainComposer}
                soundtrackUrl={soundtrackUrl}
                isLoadingSoundtrack={isLoadingSoundtrack}
                isRefreshingSoundtrack={isRefreshingSoundtrack}
                isPlayingSoundtrack={isPlayingSoundtrack}
                setIsPlayingSoundtrack={setIsPlayingSoundtrack}
                soundtrackProgress={soundtrackProgress}
                soundtrackDuration={soundtrackDuration}
                onSeekToPercent={(percent) => playerRef.current?.seekTo(percent)}
                onRefreshSoundtrack={handleRefreshSoundtrack}
              />
            )}

            {soundtrackUrl && (
              <div style={{ display: "none" }}>
                <ReactPlayer
                  ref={playerRef}
                  url={soundtrackUrl}
                  width="0"
                  height="0"
                  playing={isPlayingSoundtrack}
                  onPause={() => setIsPlayingSoundtrack(false)}
                  onPlay={() => setIsPlayingSoundtrack(true)}
                  onEnded={() => setIsPlayingSoundtrack(false)}
                  onProgress={(state) => setSoundtrackProgress(state.played)}
                  onDuration={(nextDuration) => setSoundtrackDuration(nextDuration)}
                  config={{
                    youtube: {
                      playerVars: {
                        showinfo: 0,
                        modestbranding: 1,
                        rel: 0,
                        autoplay: 0,
                      },
                    },
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <ProviderRedirectModal
        pendingRedirectLink={pendingRedirectLink}
        pendingProviderName={pendingProviderName}
        onClose={() => setPendingRedirectLink(null)}
      />

      <AddToListModal
        isOpen={isAddToListModalOpen}
        onClose={() => setIsAddToListModalOpen(false)}
        tmdbId={id}
        mediaType={mediaType as "movie" | "tv"}
      />

      {mediaType === "movie" && (
        <PostWatchMovieReactionDrawer
          isOpen={isMovieReactionDrawerOpen}
          onClose={() => setIsMovieReactionDrawerOpen(false)}
          tmdbId={String(id)}
          movieTitle={title}
          releaseYear={details?.release_date?.substring(0, 4)}
          cast={movieCast}
          watchProviders={details?.["watch/providers"]?.results?.[userCountry]?.flatrate || []}
        />
      )}

      <ImageLightboxModal
        isOpen={isLightboxOpen}
        images={allImages}
        currentIndex={currentImageIndex}
        setCurrentIndex={setCurrentImageIndex}
        title={title}
        onClose={() => setIsLightboxOpen(false)}
      />
    </main>
  );
}
