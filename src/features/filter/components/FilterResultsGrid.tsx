"use client";

import { motion } from "framer-motion";
import { InfiniteScroll } from "@/components/ui/InfiniteScroll";
import { FilterTmdbItem } from "../data/filterCatalog";

interface FilterResultsGridProps {
  results: FilterTmdbItem[];
  isLoading: boolean;
  errorMsg: string | null;
  hasNextPage: boolean;
  isFetchingMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  onSelectItem: (item: FilterTmdbItem) => void;
  watchlistShows: string[];
  watchlistMovies: string[];
  togglingId: number | null;
  onToggleWatchlist: (e: React.MouseEvent, item: FilterTmdbItem) => void;
}

/**
 * Renders the Filter page results container: skeleton loader, connection error retry,
 * empty state, or infinite-scrolling poster grid with quick watchlist buttons.
 */
export function FilterResultsGrid({
  results,
  isLoading,
  errorMsg,
  hasNextPage,
  isFetchingMore,
  onLoadMore,
  onRetry,
  onSelectItem,
  watchlistShows,
  watchlistMovies,
  togglingId,
  onToggleWatchlist,
}: FilterResultsGridProps) {
  return (
    <div className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 sm:py-8">
      {isLoading && results.length === 0 ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3 sm:gap-4">
          {[...Array(14)].map((_, i) => (
            <div
              key={i}
              className="aspect-[2/3] bg-zinc-900 rounded-xl animate-pulse border border-zinc-800/50"
            />
          ))}
        </div>
      ) : errorMsg ? (
        <div className="text-center py-20 px-4">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-red-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h3 className="text-xl font-bold text-white mb-2">Connection Failed</h3>
          <p className="text-zinc-400 mb-6">{errorMsg}</p>
          <button
            onClick={onRetry}
            className="bg-white text-black font-bold py-2 px-6 rounded-md hover:bg-zinc-200 transition-colors"
          >
            Retry Connection
          </button>
        </div>
      ) : results.length > 0 ? (
        <div className="pb-10">
          <InfiniteScroll hasMore={hasNextPage} isLoading={isFetchingMore} onLoadMore={onLoadMore}>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3 sm:gap-4 mb-8">
              {results.map((item, idx) => {
                const isShow = item.media_type === "tv";
                const watchlist = isShow ? watchlistShows : watchlistMovies;
                const isAdded = watchlist.includes(item.id.toString());
                const isToggling = togglingId === item.id;
                const releaseYear = item.release_date
                  ? item.release_date.split("-")[0]
                  : item.first_air_date
                    ? item.first_air_date.split("-")[0]
                    : "";

                return (
                  <motion.div
                    key={`${item.id}-${idx}`}
                    initial={{ opacity: 0, y: 18, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: 0.35,
                      delay: Math.min((idx % 14) * 0.03, 0.35),
                      ease: [0.21, 0.47, 0.32, 0.98],
                    }}
                    className="group cursor-pointer flex flex-col gap-2"
                    onClick={() => onSelectItem(item)}
                  >
                    <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800/50 shadow-lg group-hover:scale-105 group-hover:shadow-2xl transition-all duration-300">
                      <img
                        src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                        alt={item.title || item.name}
                        className="w-full h-full object-cover animate-in fade-in duration-300"
                      />

                      {item.vote_average ? (
                        <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 bg-black/70 backdrop-blur-md px-1.5 py-0.5 rounded border border-white/10 flex items-center gap-1 z-10">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-yellow-500" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                          <span className="text-[9px] sm:text-[10px] font-bold text-white">
                            {item.vote_average.toFixed(1)}
                          </span>
                        </div>
                      ) : null}

                      <div className="absolute inset-0 bg-black/60 opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                      <button
                        type="button"
                        disabled={isToggling}
                        onClick={(e) => onToggleWatchlist(e, item)}
                        className={`absolute top-2 right-2 w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center transition-all duration-300 z-20 shadow-lg md:opacity-0 md:scale-75 md:group-hover:opacity-100 md:group-hover:scale-100 ${
                          isAdded
                            ? "bg-green-500 hover:bg-green-600 text-white"
                            : "bg-white/90 hover:bg-white text-black"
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
                    </div>

                    <div>
                      <h3 className="text-[11px] sm:text-xs font-bold text-zinc-200 truncate group-hover:text-white transition-colors">
                        {item.title || item.name}
                      </h3>
                      <div className="flex items-center gap-1 sm:gap-2 mt-0.5">
                        <span className="text-[9px] sm:text-[10px] text-zinc-500 font-medium">
                          {releaseYear}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </InfiniteScroll>
        </div>
      ) : (
        <div className="text-center py-20 px-4">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 sm:h-16 sm:w-16 text-zinc-700 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="text-lg sm:text-xl font-bold text-zinc-400">No results found</h3>
          <p className="text-sm sm:text-base text-zinc-600 mt-2">
            Try relaxing your filters or clearing them to see more.
          </p>
        </div>
      )}
    </div>
  );
}
