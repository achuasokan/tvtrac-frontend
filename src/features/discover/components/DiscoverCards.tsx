"use client";

import { motion } from "framer-motion";
import { DiscoverTmdbItem, getPersonRoleLabel } from "../data/discoverCatalog";

interface WatchlistQuickButtonProps {
  isAdded: boolean;
  isToggling: boolean;
  onClick: (e: React.MouseEvent) => void;
}

function WatchlistQuickButton({ isAdded, isToggling, onClick }: WatchlistQuickButtonProps) {
  return (
    <button
      type="button"
      disabled={isToggling}
      onClick={onClick}
      className={`absolute top-2 right-2 w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center transition-all duration-300 z-20 shadow-lg md:opacity-0 md:scale-75 md:group-hover:opacity-100 md:group-hover:scale-100 ${
        isAdded ? "bg-green-500 hover:bg-green-600 text-white" : "bg-white/90 hover:bg-white text-black"
      }`}
      title={isAdded ? "Remove from Watchlist" : "Add to Watchlist"}
    >
      {isToggling ? (
        <div className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-current/40 border-t-current rounded-full animate-spin" />
      ) : isAdded ? (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 sm:h-4 sm:w-4" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 sm:h-4 sm:w-4" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
        </svg>
      )}
    </button>
  );
}

interface DiscoverPosterCardProps {
  item: DiscoverTmdbItem;
  index: number;
  showMediaBadge: boolean;
  isAdded: boolean;
  isToggling: boolean;
  onSelect: () => void;
  onToggleWatchlist: (e: React.MouseEvent) => void;
}

export function DiscoverPosterCard({
  item,
  index,
  showMediaBadge,
  isAdded,
  isToggling,
  onSelect,
  onToggleWatchlist,
}: DiscoverPosterCardProps) {
  const year = item.release_date
    ? item.release_date.split("-")[0]
    : item.first_air_date
      ? item.first_air_date.split("-")[0]
      : "";

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.35,
        delay: Math.min((index % 12) * 0.03, 0.35),
        ease: [0.21, 0.47, 0.32, 0.98],
      }}
      className="group cursor-pointer flex flex-col gap-2"
      onClick={onSelect}
    >
      <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800/50 shadow-lg group-hover:scale-105 group-hover:shadow-2xl transition-all duration-300">
        <img
          src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
          alt={item.title || item.name}
          className="w-full h-full object-cover animate-in fade-in duration-300"
        />

        <div className="absolute top-2 left-2 flex gap-1.5 z-10">
          {item.vote_average ? (
            <div className="bg-black/70 backdrop-blur-md px-1.5 py-0.5 rounded border border-white/10 flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-yellow-500" viewBox="0 0 20 20" fill="currentColor">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="text-[10px] font-bold text-white">{item.vote_average.toFixed(1)}</span>
            </div>
          ) : null}
        </div>

        <div className="absolute inset-0 bg-black/60 opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

        <WatchlistQuickButton isAdded={isAdded} isToggling={isToggling} onClick={onToggleWatchlist} />
      </div>

      <div>
        <h3 className="text-xs sm:text-sm font-bold text-zinc-200 truncate group-hover:text-white transition-colors">
          {item.title || item.name}
        </h3>
        <div className="flex items-center gap-1.5 mt-0.5">
          {showMediaBadge && (
            <>
              <span className="text-[9px] sm:text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
                {item.media_type === "tv" ? "TV Show" : "Movie"}
              </span>
              <span className="w-1 h-1 rounded-full bg-zinc-700" />
            </>
          )}
          <span className="text-[10px] text-zinc-500 font-medium">{year}</span>
        </div>
      </div>
    </motion.div>
  );
}

interface DiscoverUpcomingCardProps {
  item: DiscoverTmdbItem;
  isAdded: boolean;
  isToggling: boolean;
  onSelect: () => void;
  onToggleWatchlist: (e: React.MouseEvent) => void;
}

export function DiscoverUpcomingCard({
  item,
  isAdded,
  isToggling,
  onSelect,
  onToggleWatchlist,
}: DiscoverUpcomingCardProps) {
  const rawDate = item.release_date || item.first_air_date;
  const parsedDate = rawDate ? new Date(`${rawDate}T00:00:00`) : null;
  const currentYear = new Date().getFullYear();
  const formattedBadge = parsedDate
    ? `${parsedDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })}${parsedDate.getFullYear() > currentYear ? ` '${String(parsedDate.getFullYear()).slice(-2)}` : ""}`
    : "";

  return (
    <div
      className="w-[31%] sm:w-[155px] shrink-0 snap-start group cursor-pointer flex flex-col gap-2"
      onClick={onSelect}
    >
      <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800/50 shadow-lg group-hover:scale-105 group-hover:shadow-2xl transition-all duration-300">
        <img
          src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
          alt={item.title || item.name}
          className="w-full h-full object-cover animate-in fade-in duration-300"
          loading="lazy"
        />

        {formattedBadge && (
          <div className="absolute top-2 left-2 bg-black/75 backdrop-blur-md px-1.5 py-0.5 rounded border border-[#2dd4bf]/30 z-10">
            <span className="text-[10px] font-bold text-[#2dd4bf] tracking-wide">
              {formattedBadge}
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-black/60 opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

        <WatchlistQuickButton isAdded={isAdded} isToggling={isToggling} onClick={onToggleWatchlist} />
      </div>

      <div>
        <h3 className="text-xs sm:text-sm font-bold text-zinc-200 truncate group-hover:text-white transition-colors">
          {item.title || item.name}
        </h3>
        <span className="text-[10px] text-zinc-500 font-medium block mt-0.5">
          {item.media_type === "tv" ? "Series" : "Movie"}
        </span>
      </div>
    </div>
  );
}

export function DiscoverPersonCard({
  person,
  showRole = true,
  onSelect,
}: {
  person: DiscoverTmdbItem;
  showRole?: boolean;
  onSelect: () => void;
}) {
  const subtitle = showRole ? getPersonRoleLabel(person) : null;

  return (
    <div
      onClick={onSelect}
      className="shrink-0 w-24 sm:w-28 md:w-32 flex flex-col items-center text-center group/person cursor-pointer pt-2.5 pb-1 px-1 snap-start"
    >
      <div className="relative w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full overflow-hidden bg-zinc-900 border-2 border-zinc-800/80 group-hover/person:border-[#2dd4bf] group-hover/person:scale-105 shadow-xl group-hover/person:shadow-[0_0_20px_rgba(45,212,191,0.2)] transition-all duration-300 mb-2.5">
        {person.profile_path ? (
          <img
            src={`https://image.tmdb.org/t/p/w185${person.profile_path}`}
            alt={person.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-zinc-600 bg-zinc-900">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 sm:h-12 sm:w-12" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
            </svg>
          </div>
        )}
      </div>
      <p className="text-xs sm:text-sm font-bold text-zinc-200 truncate w-full group-hover/person:text-[#2dd4bf] transition-colors">
        {person.name}
      </p>
      {subtitle && (
        <span className="text-[11px] sm:text-xs text-zinc-400 font-medium truncate w-full mt-0.5">
          {subtitle}
        </span>
      )}
    </div>
  );
}
