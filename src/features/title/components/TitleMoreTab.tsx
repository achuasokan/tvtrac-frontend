"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Music, Pause, Play, RotateCcw } from "lucide-react";
import { BoxOfficeCard } from "@/features/title/components/BoxOfficeCard";
import { MediaGallery } from "@/features/title/components/MediaGallery";
import { ExternalLinksHub } from "@/features/title/components/ExternalLinksHub";
import { fetchFranchiseMeta, franchiseMetaQueryKey } from "@/features/discover/utils/franchiseMeta";
import { withAlpha } from "@/features/discover/utils/franchiseTimeline";
import {
  buildFranchiseUrl,
  findParentUniverseForTitle,
} from "@/features/discover/utils/universeMatcher";

interface TitleMoreTabProps {
  mediaType: string;
  details: any;
  dominantColor: string | null;
  mainComposer: any;
  soundtrackUrl: string | null;
  isLoadingSoundtrack: boolean;
  isRefreshingSoundtrack: boolean;
  isPlayingSoundtrack: boolean;
  setIsPlayingSoundtrack: (playing: boolean) => void;
  soundtrackProgress: number;
  soundtrackDuration: number;
  onSeekToPercent: (percent: number) => void;
  onRefreshSoundtrack: () => void;
}

/**
 * Renders the "More" tab on title details: OMDb awards/age rating, collection banner,
 * soundtrack player + composer info, box office stats, media gallery, and external links.
 */
export function TitleMoreTab({
  mediaType,
  details,
  dominantColor,
  mainComposer,
  soundtrackUrl,
  isLoadingSoundtrack,
  isRefreshingSoundtrack,
  isPlayingSoundtrack,
  setIsPlayingSoundtrack,
  soundtrackProgress,
  soundtrackDuration,
  onSeekToPercent,
  onRefreshSoundtrack,
}: TitleMoreTabProps) {
  const titleText = details.title || details.name;
  const soundtrackSearchQuery = encodeURIComponent(
    `${titleText} ${mainComposer ? `${mainComposer.name} ` : ""}Soundtrack`
  );

  const hasRating =
    Boolean(details?.omdb?.Rated) &&
    details.omdb.Rated !== "N/A" &&
    details.omdb.Rated !== "Not Rated";
  const hasAwards = Boolean(details?.omdb?.Awards) && details.omdb.Awards !== "N/A";
  const parentUniverse = findParentUniverseForTitle(details, mediaType);

  const { data: universeMeta } = useQuery({
    queryKey: parentUniverse ? franchiseMetaQueryKey(parentUniverse) : ["franchise-meta-none"],
    queryFn: () => fetchFranchiseMeta(parentUniverse!),
    enabled: Boolean(parentUniverse),
    staleTime: 1000 * 60 * 60 * 6,
  });

  const universeGlowColor = dominantColor || "#2dd4bf";

  return (
    <div className="animate-in fade-in duration-300 w-full flex flex-col items-center justify-center min-h-[120px] px-0">
      <div className="w-full max-w-5xl mx-auto mt-4 sm:mt-6 mb-8">
        {(hasAwards || hasRating) && (
          <div className="w-full max-w-3xl mx-auto mb-4 sm:mb-6 px-0 sm:px-2 outline-none">
            <div className="flex flex-row flex-wrap items-start justify-center sm:justify-start gap-6 sm:gap-10 md:gap-16">
              {hasRating && (
                <div className="flex flex-col items-center sm:items-start gap-1 sm:gap-2">
                  <span className="text-[8px] sm:text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em]">
                    Rating
                  </span>
                  <div className="px-2.5 sm:px-4 py-1 sm:py-1.5 border-2 border-zinc-600 rounded-md">
                    <span className="text-sm sm:text-xl md:text-2xl font-extrabold text-white tracking-tight">
                      {details.omdb.Rated}
                    </span>
                  </div>
                </div>
              )}

              {hasAwards && (
                <div className="flex flex-col items-center sm:items-start gap-1 sm:gap-2 flex-1 min-w-[140px]">
                  <span className="text-[8px] sm:text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em]">
                    Awards
                  </span>
                  <p className="text-xs sm:text-sm md:text-base font-semibold text-zinc-200 text-center sm:text-left leading-snug">
                    {details.omdb.Awards}
                  </p>
                </div>
              )}
            </div>
            <div className="w-full h-px bg-zinc-800/60 mt-4 sm:mt-5" />
          </div>
        )}

        {details?.belongs_to_collection && (
          <div className="relative w-full max-w-3xl mx-auto mb-5 sm:mb-6 rounded-xl overflow-hidden border border-zinc-800 hover:border-zinc-600/80 transition-colors shadow-2xl bg-zinc-950 text-left flex flex-col sm:flex-row">
            {/* Primary Series Half */}
            <Link
              href={`/discover/franchise/collection/${details.belongs_to_collection.id}/${encodeURIComponent(details.belongs_to_collection.name || "Collection")}`}
              className="relative flex-1 min-w-0 p-4 sm:p-6 md:p-7 flex items-center justify-between gap-3 group overflow-hidden"
            >
              {(details.belongs_to_collection.backdrop_path || details.backdrop_path) && (
                <img
                  src={`https://image.tmdb.org/t/p/w780${details.belongs_to_collection.backdrop_path || details.backdrop_path}`}
                  alt={details.belongs_to_collection.name}
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-55 group-hover:scale-105 transition-all duration-500"
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/30" />

              <div className="relative z-10 min-w-0 flex flex-col justify-center">
                <span className="text-[10px] sm:text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1">
                  Part of a Series
                </span>
                <h3 className="text-base sm:text-xl md:text-2xl font-extrabold text-white tracking-tight leading-tight group-hover:text-amber-50 transition-colors truncate">
                  {details.belongs_to_collection.name}
                </h3>
              </div>

              <div className="relative z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/10 flex items-center justify-center backdrop-blur-sm group-hover:bg-white/20 transition-colors shrink-0">
                <ArrowRight className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-white group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>

            {/* Integrated Full Universe Split Half */}
            {parentUniverse && (
              <Link
                href={buildFranchiseUrl(parentUniverse)}
                className="relative sm:w-[34%] md:w-[32%] shrink-0 px-4 py-3 sm:p-5 md:p-6 flex items-center justify-between gap-3 border-t sm:border-t-0 sm:border-l border-white/10 group overflow-hidden transition-colors"
                style={{
                  background: `radial-gradient(120% 100% at 100% 50%, ${withAlpha(universeGlowColor, 0.22)} 0%, rgba(12,12,16,0.92) 78%)`,
                }}
              >
                {(universeMeta?.backdrop || universeMeta?.poster) && (
                  <img
                    src={universeMeta.backdrop || universeMeta.poster!}
                    alt={parentUniverse.name}
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-55 group-hover:scale-105 transition-all duration-500"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/30" />

                <div className="relative z-10 min-w-0 flex flex-col justify-center">
                  <span
                    className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-[0.2em] mb-0.5 sm:mb-1"
                    style={{ color: universeGlowColor }}
                  >
                    Full Universe
                  </span>
                  <span className="text-sm sm:text-lg md:text-xl font-extrabold text-white tracking-tight leading-tight truncate">
                    {parentUniverse.name}
                  </span>
                  {universeMeta?.countLabel && (
                    <span className="text-[10px] sm:text-[11px] font-semibold text-zinc-400 mt-0.5">
                      {universeMeta.countLabel}
                    </span>
                  )}
                </div>

                <ArrowRight
                  className="relative z-10 w-4 h-4 text-zinc-300 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0"
                  style={{ color: universeGlowColor }}
                />
              </Link>
            )}
          </div>
        )}

        {!details?.belongs_to_collection && parentUniverse && (
          <Link
            href={buildFranchiseUrl(parentUniverse)}
            className="block w-full max-w-3xl mx-auto mb-5 sm:mb-6 group text-left"
          >
            <div className="relative w-full h-24 sm:h-32 md:h-40 rounded-xl overflow-hidden border border-zinc-800 hover:border-zinc-500 transition-colors shadow-2xl bg-zinc-900">
              {(universeMeta?.backdrop || details.backdrop_path || universeMeta?.poster) && (
                <img
                  src={
                    universeMeta?.backdrop ||
                    (details.backdrop_path
                      ? `https://image.tmdb.org/t/p/w780${details.backdrop_path}`
                      : universeMeta!.poster!)
                  }
                  alt={parentUniverse.name}
                  className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-opacity duration-500"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />
              <div className="absolute inset-0 p-4 sm:p-6 md:p-8 flex flex-col justify-center pr-16">
                <span
                  className="text-[10px] sm:text-xs font-bold uppercase tracking-widest mb-1 sm:mb-2"
                  style={{ color: universeGlowColor }}
                >
                  Part of a Universe
                </span>
                <h3 className="text-lg sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-tight group-hover:text-amber-50 transition-colors truncate">
                  {parentUniverse.name}
                </h3>
              </div>
              <div className="absolute right-4 sm:right-6 md:right-8 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/10 flex items-center justify-center backdrop-blur-sm group-hover:bg-white/20 transition-colors">
                <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5 text-white group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          </Link>
        )}

        {soundtrackUrl ? (
          <div
            className="w-[95%] sm:w-full max-w-[320px] sm:max-w-[400px] md:max-w-[450px] mx-auto flex items-center rounded-full h-12 sm:h-14 md:h-16 shadow-md relative backdrop-blur-3xl transition-colors duration-700"
            style={{
              backgroundColor: dominantColor
                ? dominantColor.replace("rgb", "rgba").replace(")", ", 0.15)")
                : "#151515",
              border: dominantColor
                ? `1px solid ${dominantColor.replace("rgb", "rgba").replace(")", ", 0.1)")}`
                : "1px solid transparent",
              boxShadow: dominantColor
                ? `0 10px 30px -15px ${dominantColor.replace("rgb", "rgba").replace(")", ", 0.3)")}`
                : undefined,
            }}
          >
            <div className="h-full aspect-square rounded-full overflow-hidden shrink-0 bg-black relative border-none">
              {details.poster_path ? (
                <img
                  src={`https://image.tmdb.org/t/p/w200${details.poster_path}`}
                  alt="Album Art"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-zinc-800">
                  <Music className="w-4 h-4 text-zinc-500" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/10" />
            </div>

            <div className="flex-1 flex flex-col justify-center px-3 sm:px-4 md:px-5 min-w-0 gap-0.5 md:gap-1">
              <h3 className="text-white font-bold text-[11px] sm:text-xs md:text-sm truncate w-full">
                {titleText}
              </h3>

              <div className="flex items-center gap-1.5 md:gap-2 w-full">
                <span className="text-[8px] sm:text-[9px] md:text-[10px] font-medium text-zinc-500 tabular-nums w-7 sm:w-8 md:w-10 text-right shrink-0">
                  {Math.floor((soundtrackProgress * soundtrackDuration) / 60)}:
                  {Math.floor((soundtrackProgress * soundtrackDuration) % 60)
                    .toString()
                    .padStart(2, "0")}
                </span>

                <div
                  className="flex-1 min-w-[40px] h-1 sm:h-1.5 bg-zinc-800 rounded-full overflow-hidden relative cursor-pointer"
                  onClick={(e) => {
                    const bounds = e.currentTarget.getBoundingClientRect();
                    const percent = (e.clientX - bounds.left) / bounds.width;
                    onSeekToPercent(percent);
                  }}
                >
                  <div
                    className="h-full absolute left-0 top-0 transition-all duration-150 ease-linear rounded-full"
                    style={{
                      width: `${soundtrackProgress * 100}%`,
                      backgroundColor: dominantColor || "#e5e5e5",
                    }}
                  />
                </div>

                <span className="text-[8px] sm:text-[9px] md:text-[10px] font-medium text-zinc-500 tabular-nums w-7 sm:w-8 md:w-10 shrink-0">
                  {Math.floor(soundtrackDuration / 60)}:
                  {Math.floor(soundtrackDuration % 60)
                    .toString()
                    .padStart(2, "0")}
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsPlayingSoundtrack(!isPlayingSoundtrack)}
              className="h-10 w-10 sm:h-11 sm:w-11 md:h-14 md:w-14 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 hover:scale-105 active:scale-95 cursor-pointer mr-1 md:mr-1.5"
              style={{ backgroundColor: dominantColor || "#e5e5e5", color: "#000000" }}
            >
              {isPlayingSoundtrack ? (
                <Pause className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
              ) : (
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current ml-0.5" />
              )}
            </button>
          </div>
        ) : isLoadingSoundtrack ? (
          <div className="flex flex-col items-center gap-3 mt-4 py-4">
            <div className="w-8 h-8 border-2 border-zinc-800 border-t-zinc-400 rounded-full animate-spin" />
            <p className="text-zinc-500 font-medium text-[11px] tracking-wider uppercase">
              Locating official theme...
            </p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 mt-4 sm:mt-5 max-w-lg mx-auto px-4">
          <a
            href={`https://open.spotify.com/search/${soundtrackSearchQuery}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-[#1DB954]/15 border border-white/5 hover:border-[#1DB954]/30 text-[11px] sm:text-xs font-semibold text-zinc-300 hover:text-[#1DB954] transition-all duration-200 group shadow-sm active:scale-95"
            title="Listen on Spotify"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-3.5 h-3.5 fill-[#1DB954] group-hover:scale-110 transition-transform shrink-0"
            >
              <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.502 17.307c-.216.354-.674.467-1.028.252-2.825-1.728-6.381-2.119-10.569-1.163-.404.093-.807-.156-.9-.56-.093-.404.156-.807.56-.9 4.582-1.047 8.528-.6 11.685 1.343.354.215.467.674.252 1.028zm1.469-3.266c-.272.443-.852.585-1.295.313-3.235-1.988-8.165-2.564-11.99-1.402-.497.151-1.024-.135-1.175-.632-.151-.497.135-1.024.632-1.175 4.38-1.33 9.816-.688 13.515 1.581.443.272.585.852.313 1.295zm.126-3.41c-3.879-2.304-10.27-2.516-13.978-1.39-.594.18-1.222-.156-1.402-.75-.18-.594.156-1.222.75-1.402 4.258-1.293 11.31-1.048 15.753 1.587.534.317.708 1.01.391 1.544-.317.534-1.01.708-1.544.391z" />
            </svg>
            <span>Spotify</span>
          </a>

          <a
            href={`https://music.apple.com/search?term=${soundtrackSearchQuery}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-[#FA2D48]/15 border border-white/5 hover:border-[#FA2D48]/30 text-[11px] sm:text-xs font-semibold text-zinc-300 hover:text-[#FA2D48] transition-all duration-200 group shadow-sm active:scale-95"
            title="Listen on Apple Music"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-3.5 h-3.5 fill-[#FA2D48] group-hover:scale-110 transition-transform shrink-0"
            >
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 7.17c.6-1.04.85-2.07.76-3.17-1.03.07-2.14.7-2.73 1.4-.55.65-.96 1.7-.85 2.76 1.13.09 2.22-.54 2.82-.99z" />
            </svg>
            <span>Apple Music</span>
          </a>

          <a
            href={`https://music.youtube.com/search?q=${soundtrackSearchQuery}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-[#FF0000]/15 border border-white/5 hover:border-[#FF0000]/30 text-[11px] sm:text-xs font-semibold text-zinc-300 hover:text-[#FF4E45] transition-all duration-200 group shadow-sm active:scale-95"
            title="Listen on YouTube Music"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-3.5 h-3.5 fill-[#FF0000] group-hover:scale-110 transition-transform shrink-0"
            >
              <path d="M12 0C5.376 0 0 5.376 0 12s5.376 12 12 12 12-5.376 12-12S18.624 0 12 0zm0 19c-3.864 0-7-3.136-7-7s3.136-7 7-7 7 3.136 7 7-3.136 7-7 7zm0-11.5c-2.484 0-4.5 2.016-4.5 4.5s2.016 4.5 4.5 4.5 4.5-2.016 4.5-4.5-2.016-4.5-4.5-4.5zm-1 6.5l3-2-3-2v4z" />
            </svg>
            <span>YT Music</span>
          </a>

          {soundtrackUrl && (
            <button
              onClick={onRefreshSoundtrack}
              disabled={isRefreshingSoundtrack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 text-[10px] sm:text-[11px] font-medium text-zinc-400 hover:text-zinc-200 transition-all duration-200 active:scale-95 disabled:opacity-50 cursor-pointer"
              title="Search for another official soundtrack if this track isn't right"
            >
              <RotateCcw
                className={`w-3 h-3 ${isRefreshingSoundtrack ? "animate-spin text-zinc-200" : "text-zinc-500"}`}
              />
              <span>{isRefreshingSoundtrack ? "Refreshing..." : "Wrong track?"}</span>
            </button>
          )}
        </div>

        <div className="w-full max-w-2xl mx-auto mt-4 sm:mt-5 mb-4 sm:mb-6 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-100 px-0 sm:px-2">
          <div className="flex flex-row items-center justify-center sm:justify-between gap-6 sm:gap-10 md:gap-16">
            {mainComposer && (
              <div className="flex items-center gap-3 sm:gap-5 md:gap-7 flex-1 justify-center sm:justify-end text-left">
                <Link
                  href={`/person/${mainComposer.id}`}
                  className="w-10 h-10 sm:w-16 sm:h-16 md:w-24 md:h-24 rounded-full overflow-hidden bg-zinc-900 border-2 border-zinc-800 hover:border-zinc-500 transition-colors shadow-xl shrink-0"
                >
                  {mainComposer.profile_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w200${mainComposer.profile_path}`}
                      className="w-full h-full object-cover"
                      alt={mainComposer.name}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Music className="w-4 h-4 md:w-8 md:h-8 text-zinc-600" />
                    </div>
                  )}
                </Link>
                <div className="flex flex-col items-start">
                  <span className="text-[8px] sm:text-[10px] md:text-xs font-bold text-zinc-500 uppercase tracking-[0.2em] mb-0.5 sm:mb-1">
                    Music By
                  </span>
                  <Link
                    href={`/person/${mainComposer.id}`}
                    className="text-sm sm:text-xl md:text-3xl font-extrabold text-white hover:text-zinc-300 transition-colors tracking-tight text-left max-w-[130px] sm:max-w-none leading-tight"
                  >
                    {mainComposer.name}
                  </Link>
                </div>
              </div>
            )}

            {mainComposer && <div className="h-14 sm:h-20 md:h-28 w-px bg-zinc-800/80 shrink-0" />}

            <div className="flex flex-col items-start text-left flex-1 justify-center">
              <span className="text-[8px] sm:text-[10px] md:text-xs font-bold text-zinc-500 uppercase tracking-[0.2em] mb-0.5 sm:mb-1">
                Original Soundtrack
              </span>
              <span className="text-sm sm:text-xl md:text-3xl font-extrabold text-white tracking-tight">
                {details.release_date?.substring(0, 4) ||
                  details.first_air_date?.substring(0, 4) ||
                  "TBA"}
              </span>
              <span className="text-xs sm:text-sm md:text-lg font-medium text-zinc-400 mt-0.5 sm:mt-1">
                {soundtrackDuration > 0 ? `${Math.floor(soundtrackDuration / 60)} Minutes` : "Full Score"}
              </span>
              {details.production_companies && details.production_companies.length > 0 && (
                <span className="text-[7px] sm:text-[8px] md:text-[10px] font-semibold text-zinc-600 uppercase tracking-widest mt-2 sm:mt-4 max-w-[150px] sm:max-w-[220px]">
                  ℗ Released by {details.production_companies[0].name}
                </span>
              )}
            </div>
          </div>
        </div>

        <BoxOfficeCard mediaType={mediaType} details={details} dominantColor={dominantColor} />

        <MediaGallery
          images={details?.images?.backdrops}
          titleName={titleText}
          dominantColor={dominantColor}
        />

        <ExternalLinksHub details={details} dominantColor={dominantColor} />
      </div>
    </div>
  );
}
