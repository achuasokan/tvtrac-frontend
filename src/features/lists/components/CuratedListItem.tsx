"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ViewMode } from "../utils/listDetailOptions";

interface CuratedListItemProps {
  item: any;
  idx: number;
  detail: any;
  viewMode?: ViewMode;
}

/**
 * Renders a curated featured-list title card in either compact horizontal list layout or ranked grid poster layout.
 */
export function CuratedListItem({
  item,
  idx,
  detail,
  viewMode = "grid",
}: CuratedListItemProps) {
  const [isImgLoaded, setIsImgLoaded] = useState(false);
  const title = detail?.title || detail?.name || "Title";
  const poster = detail?.poster_path
    ? `https://image.tmdb.org/t/p/w342${detail.poster_path}`
    : null;
  const rating = detail?.vote_average ? detail.vote_average.toFixed(1) : null;
  const year = (detail?.release_date || detail?.first_air_date || "").slice(0, 4);
  const displayRank = item.rank ? item.rank : idx + 1;
  const key = `${item.mediaType}-${item.tmdbId}`;

  if (viewMode === "list") {
    const backdropUrl = detail?.backdrop_path
      ? `https://image.tmdb.org/t/p/w780${detail.backdrop_path}`
      : poster;

    return (
      <Link
        href={`/title/${item.mediaType}/${item.tmdbId}`}
        className="group relative overflow-hidden flex items-center gap-3 p-2.5 sm:p-3 h-28 sm:h-32 rounded-2xl bg-zinc-950 border border-zinc-800/80 hover:border-white/25 transition-all"
      >
        {backdropUrl && (
          <div className="pointer-events-none absolute inset-y-0 right-0 w-3/4 z-0 overflow-hidden">
            <img
              src={backdropUrl}
              alt=""
              className="w-full h-full object-cover opacity-50 group-hover:opacity-70 group-hover:scale-105 transition-all duration-500"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/70 via-transparent to-transparent" />
          </div>
        )}

        <div className="relative z-10 w-14 sm:w-16 aspect-[2/3] rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shadow-lg shrink-0">
          {poster ? (
            <img src={poster} alt={title} className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-600 text-[10px]">
              —
            </div>
          )}
        </div>

        <div className="relative z-10 min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-black text-zinc-500 tabular-nums shrink-0">
              #{displayRank}
            </span>
            <h4 className="text-sm sm:text-base font-bold text-white truncate group-hover:text-[#2dd4bf] transition-colors drop-shadow">
              {title}
            </h4>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-300 mt-0.5 font-medium">
            {year && <span>{year}</span>}
            {year && <span>•</span>}
            <span className="capitalize">{item.mediaType === "tv" ? "TV Show" : "Movie"}</span>
            {rating && (
              <>
                <span>•</span>
                <span className="text-amber-400 font-bold">★ {rating}</span>
              </>
            )}
          </div>
          {detail?.overview && (
            <p className="text-[11px] sm:text-xs text-zinc-400 truncate mt-1.5">{detail.overview}</p>
          )}
        </div>
      </Link>
    );
  }

  return (
    <motion.div
      key={key}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.25,
        delay: Math.min((idx % 24) * 0.015, 0.2),
        ease: [0.21, 0.47, 0.32, 0.98],
      }}
    >
      <Link
        href={`/title/${item.mediaType}/${item.tmdbId}`}
        className="group relative isolate flex flex-col bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800/80 hover:border-white/35 hover:-translate-y-2 hover:scale-[1.03] hover:shadow-[0_14px_28px_rgba(0,0,0,0.85)] transition-all duration-300 h-full"
      >
        <div className="aspect-[2/3] w-full relative bg-zinc-800 overflow-hidden">
          <div className="absolute bottom-2 right-2 z-10 w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-full bg-black/80 backdrop-blur-md border border-white/10 text-[10px] sm:text-[11px] font-black text-white shadow-lg pointer-events-none">
            {displayRank}
          </div>

          {!isImgLoaded && poster && (
            <div className="absolute inset-0 bg-zinc-800/80 animate-pulse" />
          )}

          {poster ? (
            <img
              src={poster}
              alt={title}
              onLoad={() => setIsImgLoaded(true)}
              className={`w-full h-full object-cover group-hover:scale-105 transition-all duration-500 ${
                isImgLoaded ? "opacity-100 scale-100" : "opacity-0 scale-95"
              }`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-600 text-xs">
              No Poster
            </div>
          )}

          {rating && (
            <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] font-bold text-amber-400 border border-white/10 flex items-center gap-0.5">
              ★ {rating}
            </div>
          )}
        </div>

        <div className="p-2 flex items-center justify-between flex-1">
          <h4 className="text-white text-xs font-bold truncate group-hover:text-zinc-200 transition-colors">
            {title}
          </h4>
        </div>
      </Link>
    </motion.div>
  );
}
