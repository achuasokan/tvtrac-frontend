"use client";

import { useEffect, useRef, useState } from "react";
import { DiscoverTmdbItem } from "../data/discoverCatalog";

interface DiscoverSearchHeaderProps {
  urlQuery: string;
  inputValue: string;
  onInputChange: (val: string) => void;
  recentSearches: string[];
  trendingData?: DiscoverTmdbItem[];
  onSelectRecentSearch: (term: string) => void;
  onRemoveRecentSearch: (e: React.MouseEvent, term: string) => void;
  onClearRecentSearches: (e: React.MouseEvent) => void;
  onOpenAdvancedFilters: () => void;
}

export function DiscoverSearchHeader({
  urlQuery,
  inputValue,
  onInputChange,
  recentSearches,
  trendingData,
  onSelectRecentSearch,
  onRemoveRecentSearch,
  onClearRecentSearches,
  onOpenAdvancedFilters,
}: DiscoverSearchHeaderProps) {
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(Boolean(urlQuery));
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastHeaderScrollYRef = useRef(0);
  const headerIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (urlQuery.trim()) {
      setIsSearchOpen(true);
    }
  }, [urlQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsInputFocused(false);
        if (!inputValue.trim()) {
          setIsSearchOpen(false);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [inputValue]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.innerWidth >= 768 || isSearchOpen || inputValue.trim()) {
        setIsHeaderVisible(true);
        return;
      }

      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastHeaderScrollYRef.current;
      const atBottom =
        currentY + window.innerHeight >= document.documentElement.scrollHeight - 40;

      if (currentY <= 32 || atBottom) {
        setIsHeaderVisible(true);
      } else if (delta > 6) {
        setIsHeaderVisible(false);
      } else if (delta < -6) {
        setIsHeaderVisible(true);
      }

      lastHeaderScrollYRef.current = currentY;

      if (headerIdleTimerRef.current) {
        clearTimeout(headerIdleTimerRef.current);
      }
      headerIdleTimerRef.current = setTimeout(() => {
        setIsHeaderVisible(true);
      }, 450);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (headerIdleTimerRef.current) {
        clearTimeout(headerIdleTimerRef.current);
      }
    };
  }, [isSearchOpen, inputValue]);

  const handleSubmitTerm = (term: string) => {
    onSelectRecentSearch(term);
    setIsInputFocused(false);
  };

  return (
    <div
      className={`sticky top-0 z-40 bg-gradient-to-b from-[#050505] via-[#050505]/95 to-transparent pt-4 sm:pt-6 pb-3 sm:pb-4 px-4 transition-all duration-200 ease-out md:translate-y-0 md:opacity-100 ${
        isHeaderVisible || isSearchOpen || inputValue.trim()
          ? "translate-y-0 opacity-100"
          : "-translate-y-full opacity-0 pointer-events-none md:pointer-events-auto"
      }`}
    >
      <div ref={searchContainerRef} className="w-full max-w-5xl mx-auto relative flex flex-col">
        {!isSearchOpen && !inputValue.trim() ? (
          <div className="flex items-center justify-between h-11 sm:h-12">
            <span className="inline-flex items-baseline text-xl sm:text-2xl font-black tracking-tighter text-white select-none">
              tvtrac<span className="text-[#2dd4bf]">.</span>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsSearchOpen(true);
                  setIsInputFocused(true);
                  setTimeout(() => searchInputRef.current?.focus(), 40);
                }}
                aria-label="Open search"
                title="Search"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 hover:border-[#2dd4bf]/50 text-zinc-300 hover:text-[#2dd4bf] flex items-center justify-center active:scale-95 transition-all cursor-pointer backdrop-blur-md"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-[18px] sm:w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>

              <button
                type="button"
                onClick={onOpenAdvancedFilters}
                aria-label="Advanced Filters"
                title="Advanced Filters"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 hover:border-[#2dd4bf]/50 text-zinc-300 hover:text-[#2dd4bf] flex items-center justify-center active:scale-95 transition-all cursor-pointer backdrop-blur-md"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-[18px] sm:w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl w-full mx-auto relative flex items-center animate-in fade-in duration-150">
            <div className="group relative flex-1 flex items-center bg-zinc-950/85 hover:bg-zinc-950/95 border border-zinc-800/90 focus-within:border-[#2dd4bf]/70 focus-within:shadow-[0_0_35px_rgba(45,212,191,0.25)] rounded-tl-2xl sm:rounded-tl-3xl rounded-br-2xl sm:rounded-br-3xl rounded-tr-sm rounded-bl-sm transition-all duration-300 backdrop-blur-xl shadow-2xl">
              <div className="absolute inset-y-0 left-3.5 sm:left-5 flex items-center pointer-events-none text-zinc-500 group-focus-within:text-[#2dd4bf] transition-colors duration-200">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search movies, TV shows, actors, directors..."
                value={inputValue}
                onFocus={() => setIsInputFocused(true)}
                onChange={(e) => onInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && inputValue.trim()) {
                    handleSubmitTerm(inputValue.trim());
                  } else if (e.key === "Escape" && !inputValue.trim()) {
                    setIsInputFocused(false);
                    setIsSearchOpen(false);
                  }
                }}
                className="w-full bg-transparent text-white py-2.5 sm:py-3.5 pl-11 sm:pl-14 pr-20 sm:pr-24 focus:outline-none text-sm sm:text-base placeholder:text-zinc-500 font-medium"
              />

              <div className="absolute inset-y-0 right-2 sm:right-2.5 flex items-center gap-1 sm:gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (inputValue.length > 0) {
                      onInputChange("");
                      searchInputRef.current?.focus();
                    } else {
                      setIsInputFocused(false);
                      setIsSearchOpen(false);
                    }
                  }}
                  className="p-1.5 sm:p-2 text-zinc-500 hover:text-white rounded-lg hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
                  title={inputValue.length > 0 ? "Clear search" : "Close search"}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <div className="w-px h-5 sm:h-6 bg-zinc-800 mx-0.5" />

                <button
                  type="button"
                  onClick={onOpenAdvancedFilters}
                  className="cursor-pointer flex items-center justify-center p-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-[#2dd4bf] border border-zinc-700/80 hover:border-[#2dd4bf]/50 shadow-md active:scale-95 transition-all"
                  title="Advanced Filters"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 stroke-[2]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {(isSearchOpen || inputValue.trim()) && isInputFocused && !inputValue.trim() && (
          <div className="absolute top-full left-0 right-0 mt-1 z-50 bg-zinc-950/95 backdrop-blur-xl border border-zinc-800/90 rounded-tr-xl sm:rounded-tr-2xl rounded-bl-xl sm:rounded-bl-2xl rounded-tl-xs rounded-br-xs px-2 py-1.5 sm:px-2.5 sm:py-2 shadow-[0_8px_25px_rgba(0,0,0,0.85)] animate-in fade-in zoom-in-95 duration-150">
            {recentSearches.length > 0 ? (
              <>
                <div className="flex items-center justify-between mb-1 px-0.5">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-2.5 w-2.5 text-[#2dd4bf]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Recent Searches
                  </span>
                  <button
                    type="button"
                    onClick={onClearRecentSearches}
                    className="text-[9px] font-semibold text-zinc-500 hover:text-red-400 transition-colors cursor-pointer px-1 py-0.5 leading-none"
                  >
                    Clear All
                  </button>
                </div>

                <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {recentSearches.map((term) => (
                    <div
                      key={term}
                      onClick={() => handleSubmitTerm(term)}
                      className="group cursor-pointer flex-shrink-0 flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-tr-md rounded-bl-md rounded-tl-xs rounded-br-xs bg-zinc-900/90 hover:bg-zinc-850 border border-zinc-800/90 hover:border-[#2dd4bf]/50 text-[10px] text-zinc-300 hover:text-white transition-all duration-150 active:scale-95 shadow-sm"
                    >
                      <span className="max-w-[110px] sm:max-w-[160px] truncate font-medium leading-none">{term}</span>
                      <button
                        type="button"
                        onClick={(e) => onRemoveRecentSearch(e, term)}
                        className="p-0.5 text-zinc-500 hover:text-red-400 hover:bg-white/5 rounded transition-colors cursor-pointer"
                        title={`Remove "${term}"`}
                        aria-label={`Remove "${term}"`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between mb-1 px-0.5">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1">
                    <span className="text-[11px]">🔥</span>
                    Trending Searches
                  </span>
                </div>
                <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {(trendingData || [])
                    .slice(0, 4)
                    .map((item) => item.title || item.name)
                    .filter((term): term is string => Boolean(term))
                    .map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => handleSubmitTerm(term)}
                        className="group cursor-pointer flex-shrink-0 flex items-center px-2 py-0.5 rounded-tr-md rounded-bl-md rounded-tl-xs rounded-br-xs bg-zinc-900/90 hover:bg-zinc-850 border border-zinc-800/90 hover:border-[#2dd4bf]/50 text-[10px] text-zinc-300 hover:text-[#2dd4bf] transition-all duration-150 active:scale-95 shadow-sm"
                      >
                        <span className="max-w-[120px] sm:max-w-[180px] truncate font-medium leading-none">{term}</span>
                      </button>
                    ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
