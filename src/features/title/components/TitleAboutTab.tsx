"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { RatingsBar } from "@/components/ui/RatingsBar";
import { extractCrewNames, getProviderLink } from "../utils/titleHelpers";
import { WatchedEpisodeRef } from "../hooks/useTitleDetailsPage";
import { FranchiseTimelineLinkCard } from "./FranchiseTimelineLinkCard";
import { TvNextUpBingeBar } from "./TvNextUpBingeBar";

const MovieDiscussionSection = dynamic(
  () =>
    import("@/features/discussions/components/MovieDiscussionSection").then(
      (mod) => mod.MovieDiscussionSection
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 flex items-center justify-center text-zinc-500">
        Loading community...
      </div>
    ),
  }
);

interface TitleAboutTabProps {
  id: string;
  mediaType: string;
  title: string;
  details: any;
  dominantColor: string | null;
  userCountry: string;
  user: any;
  isWatched: boolean;
  onToggleWatched: () => void;
  movieCast: any[];
  onSelectProvider: (link: string, providerName: string) => void;
  watchedEpisodes?: WatchedEpisodeRef[];
  setWatchedEpisodes?: React.Dispatch<React.SetStateAction<WatchedEpisodeRef[]>>;
}

export function TitleAboutTab({
  id,
  mediaType,
  title,
  details,
  dominantColor,
  userCountry,
  user,
  isWatched,
  onToggleWatched,
  movieCast,
  onSelectProvider,
  watchedEpisodes,
  setWatchedEpisodes,
}: TitleAboutTabProps) {
  const router = useRouter();
  const [isOverviewExpanded, setIsOverviewExpanded] = useState(false);
  const recommendationsScrollRef = useRef<HTMLDivElement>(null);

  const handleScrollRecommendations = (direction: "left" | "right") => {
    if (recommendationsScrollRef.current) {
      const scrollAmount = 350;
      recommendationsScrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const director =
    mediaType === "tv"
      ? details.created_by?.map((c: any) => c.name).join(", ")
      : extractCrewNames(details.credits, ["Director"]);
  const writer = extractCrewNames(details.credits, ["Screenplay", "Writer", "Story", "Author"], ["Writing"]);
  const composer = extractCrewNames(details.credits, ["Original Music Composer", "Music"]);
  const dop = extractCrewNames(details.credits, ["Director of Photography", "Cinematography"]);

  const originalLangCode = details.original_language;
  const matchedLang =
    details.spoken_languages?.find((l: any) => l.iso_639_1 === originalLangCode) ||
    details.spoken_languages?.[0];
  const language = matchedLang?.english_name || originalLangCode?.toUpperCase();
  const origin = details.production_countries?.[0]?.name || details.origin_country?.[0];
  const budget =
    mediaType === "movie" && details.budget > 1000 ? `$${details.budget.toLocaleString()}` : null;
  const revenue =
    mediaType === "movie" && details.revenue > 1000 ? `$${details.revenue.toLocaleString()}` : null;
  const studios = details.production_companies?.slice(0, 3).map((c: any) => c.name).join(", ");

  const recommendationItems =
    details.recommendations?.results?.length > 0
      ? details.recommendations.results
      : details.similar?.results || [];

  const labelStyle = dominantColor
    ? { color: dominantColor, textShadow: `0 0 10px ${dominantColor}80` }
    : undefined;

  return (
    <div className="animate-in fade-in duration-300 flex flex-col items-center">
      <div className="max-w-3xl mb-8 mt-4">
        <p
          className={`text-zinc-300 text-base leading-relaxed sm:line-clamp-none ${
            isOverviewExpanded ? "" : "line-clamp-4 sm:line-clamp-none"
          }`}
        >
          {details.overview}
        </p>
        {details.overview && details.overview.length > 200 && (
          <button
            onClick={() => setIsOverviewExpanded((p) => !p)}
            className="mt-2 text-xs font-semibold text-zinc-400 hover:text-white transition-colors sm:hidden"
          >
            {isOverviewExpanded ? "Show less ↑" : "Read more ↓"}
          </button>
        )}
      </div>

      <div className="flex justify-center flex-wrap gap-2 mb-6">
        {details.genres?.map((g: any) => (
          <span
            key={g.id}
            className="text-xs font-semibold px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-full text-zinc-400 transition-all duration-300 cursor-pointer"
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = dominantColor || "#52525b";
              e.currentTarget.style.boxShadow = dominantColor ? `0 0 12px ${dominantColor}40` : "none";
              e.currentTarget.style.color = "#fff";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "#27272a";
              e.currentTarget.style.boxShadow = "none";
              e.currentTarget.style.color = "#a1a1aa";
            }}
          >
            {g.name}
          </span>
        ))}
      </div>

      <RatingsBar
        tmdbRating={details.vote_average}
        tmdbVotes={details.vote_count}
        omdb={details.omdb}
      />

      <div className="flex flex-col w-full max-w-4xl mx-auto gap-6 sm:gap-8 mb-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-y-5 gap-x-4 sm:gap-x-6 max-w-4xl mx-auto w-full px-4 mt-6 mb-4">
          {director && (
            <div className="flex flex-col pl-3 border-l-[1.5px] border-zinc-800/80">
              <span className="text-zinc-500 text-[9px] uppercase tracking-widest font-bold mb-1 transition-colors duration-1000" style={labelStyle}>
                {mediaType === "tv" ? "Creator" : "Director"}
              </span>
              <span className="text-zinc-200 text-xs sm:text-[13px] font-medium leading-snug">{director}</span>
            </div>
          )}
          {writer && (
            <div className="flex flex-col pl-3 border-l-[1.5px] border-zinc-800/80">
              <span className="text-zinc-500 text-[9px] uppercase tracking-widest font-bold mb-1 transition-colors duration-1000" style={labelStyle}>
                Writer
              </span>
              <span className="text-zinc-200 text-xs sm:text-[13px] font-medium leading-snug">{writer}</span>
            </div>
          )}
          {composer && (
            <div className="flex flex-col pl-3 border-l-[1.5px] border-zinc-800/80">
              <span className="text-zinc-500 text-[9px] uppercase tracking-widest font-bold mb-1 transition-colors duration-1000" style={labelStyle}>
                Music
              </span>
              <span className="text-zinc-200 text-xs sm:text-[13px] font-medium leading-snug">{composer}</span>
            </div>
          )}
          {dop && (
            <div className="flex flex-col pl-3 border-l-[1.5px] border-zinc-800/80">
              <span className="text-zinc-500 text-[9px] uppercase tracking-widest font-bold mb-1 transition-colors duration-1000" style={labelStyle}>
                Cinematography
              </span>
              <span className="text-zinc-200 text-xs sm:text-[13px] font-medium leading-snug">{dop}</span>
            </div>
          )}
          {language && (
            <div className="flex flex-col pl-3 border-l-[1.5px] border-zinc-800/80">
              <span className="text-zinc-500 text-[9px] uppercase tracking-widest font-bold mb-1 transition-colors duration-1000" style={labelStyle}>
                Language
              </span>
              <span className="text-zinc-200 text-xs sm:text-[13px] font-medium leading-snug">{language}</span>
            </div>
          )}
          {origin && (
            <div className="flex flex-col pl-3 border-l-[1.5px] border-zinc-800/80">
              <span className="text-zinc-500 text-[9px] uppercase tracking-widest font-bold mb-1 transition-colors duration-1000" style={labelStyle}>
                Origin
              </span>
              <span className="text-zinc-200 text-xs sm:text-[13px] font-medium leading-snug">{origin}</span>
            </div>
          )}
          {budget && (
            <div className="flex flex-col pl-3 border-l-[1.5px] border-zinc-800/80">
              <span className="text-zinc-500 text-[9px] uppercase tracking-widest font-bold mb-1 transition-colors duration-1000" style={labelStyle}>
                Budget
              </span>
              <span className="text-zinc-200 text-xs sm:text-[13px] font-medium leading-snug">{budget}</span>
            </div>
          )}
          {revenue && (
            <div className="flex flex-col pl-3 border-l-[1.5px] border-zinc-800/80">
              <span className="text-zinc-500 text-[9px] uppercase tracking-widest font-bold mb-1 transition-colors duration-1000" style={labelStyle}>
                Box Office
              </span>
              <span className="text-zinc-200 text-xs sm:text-[13px] font-medium leading-snug">{revenue}</span>
            </div>
          )}
          {studios && (
            <div className="flex flex-col pl-3 border-l-[1.5px] border-zinc-800/80 sm:col-span-2 md:col-span-4 lg:col-span-2">
              <span className="text-zinc-500 text-[9px] uppercase tracking-widest font-bold mb-1 transition-colors duration-1000" style={labelStyle}>
                {mediaType === "tv" ? "Networks" : "Studios"}
              </span>
              <span className="text-zinc-200 text-xs sm:text-[13px] font-medium leading-snug">{studios}</span>
            </div>
          )}
        </div>

        {details["watch/providers"]?.results?.[userCountry]?.flatrate && (
          <div className="flex flex-col items-center mt-2">
            <span className="block text-zinc-500 font-bold mb-4 uppercase tracking-widest text-[10px] transition-colors duration-1000" style={labelStyle}>
              Available On
            </span>
            <div className="flex flex-wrap justify-center items-center gap-4">
              {details["watch/providers"].results[userCountry].flatrate.map((provider: any) => (
                <button
                  key={provider.provider_id}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectProvider(
                      getProviderLink(
                        provider.provider_name,
                        title,
                        details["watch/providers"].results[userCountry].link
                      ),
                      provider.provider_name
                    );
                  }}
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden shadow-2xl border border-white/10 hover:scale-110 hover:border-white/30 hover:shadow-[0_0_20px_rgba(255,255,255,0.1)] transition-all block group"
                  title={`Watch on ${provider.provider_name}`}
                >
                  <img
                    src={`https://image.tmdb.org/t/p/original${provider.logo_path}`}
                    alt={provider.provider_name}
                    className="w-full h-full object-cover group-hover:brightness-110 transition-all"
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {mediaType === "tv" && watchedEpisodes && setWatchedEpisodes && (
        <TvNextUpBingeBar
          tvId={id}
          details={details}
          watchedEpisodes={watchedEpisodes}
          setWatchedEpisodes={setWatchedEpisodes}
          user={user}
          dominantColor={dominantColor}
          className="w-full max-w-3xl mx-auto mt-6 mb-4"
        />
      )}

      <FranchiseTimelineLinkCard
        id={id}
        mediaType={mediaType}
        details={details}
        dominantColor={dominantColor}
        userId={user?.id || (user as any)?._id || null}
        isWatched={isWatched}
      />

      {mediaType === "movie" && (
        <MovieDiscussionSection
          tmdbId={String(id)}
          movieTitle={title}
          releaseYear={details?.release_date?.substring(0, 4)}
          isWatched={isWatched}
          onToggleWatched={onToggleWatched}
          isLoggedIn={Boolean(user)}
          currentUserId={user?.id || (user as any)?._id}
          currentUserAvatar={user?.avatar || (user as any)?.profileImage}
          cast={movieCast}
          onRequireAuth={() => router.push("/login")}
          watchProviders={details?.["watch/providers"]?.results?.[userCountry]?.flatrate || []}
        />
      )}

      {recommendationItems.length > 0 && (
        <div className="mt-4 border-t border-zinc-800 pt-6 w-full text-center relative">
          <div className="flex items-center justify-between mb-6 px-2">
            <h3 className="text-xl font-bold text-white mb-0">You Might Also Like</h3>
            <div className="hidden sm:flex items-center rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm border border-zinc-800/80 bg-zinc-900/50 backdrop-blur-md overflow-hidden shadow-[0_0_15px_rgba(45,212,191,0.06)] group/nav">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  handleScrollRecommendations("left");
                }}
                className="cursor-pointer w-8 h-7 flex items-center justify-center text-zinc-400 hover:text-[#2dd4bf] active:scale-95 transition-all duration-200"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 group-hover/nav:-translate-x-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <div className="w-[1px] h-3.5 bg-zinc-800" />
              <button
                onClick={(e) => {
                  e.preventDefault();
                  handleScrollRecommendations("right");
                }}
                className="cursor-pointer w-8 h-7 flex items-center justify-center text-zinc-400 hover:text-[#2dd4bf] active:scale-95 transition-all duration-200"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 group-hover/nav:translate-x-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
          <div
            ref={recommendationsScrollRef}
            className="flex overflow-x-auto gap-4 pb-4 px-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] snap-x snap-mandatory"
          >
            {recommendationItems.map((item: any) => (
              <div
                key={item.id}
                className="w-32 sm:w-36 shrink-0 cursor-pointer group flex flex-col snap-start"
                onClick={() => router.push(`/title/${item.media_type || mediaType}/${item.id}`)}
              >
                <div className="aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800 mb-2.5 transition-transform group-hover:scale-105 group-hover:border-zinc-500 shadow-md relative">
                  {item.poster_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w200${item.poster_path}`}
                      alt={item.title || item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-800 text-zinc-600 text-[10px] uppercase">
                      No Image
                    </div>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs font-bold text-zinc-300 line-clamp-2 text-center leading-snug group-hover:text-white transition-colors">
                  {item.title || item.name}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
