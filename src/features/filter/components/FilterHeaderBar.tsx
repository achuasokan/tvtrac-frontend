"use client";

import { useMemo } from "react";
import { DualRangeSlider } from "@/components/ui/DualRangeSlider";
import { RandomPickButton } from "@/components/watchlist/RandomPickButton";
import {
  FilterMediaType,
  PLATFORM_OPTIONS,
  RATING_OPTIONS,
  STATUS_OPTIONS,
  getGenreOptions,
  getLanguageOptions,
  getMaturityOptions,
} from "../data/filterCatalog";
import { FilterDropdown, FilterSliderDropdown } from "./FilterDropdown";

const MEDIA_TYPE_TABS: { value: FilterMediaType; label: string }[] = [
  { value: "tv", label: "TV Shows" },
  { value: "movie", label: "Movies" },
  { value: "anime", label: "Anime" },
];

interface FilterHeaderBarProps {
  onBack: () => void;
  type: FilterMediaType;
  onTypeChange: (nextType: FilterMediaType) => void;
  pickIds: number[];
  pickMediaType: "movie" | "tv";
  showFilters: boolean;
  onToggleFilters: () => void;
  activeFilterCount: number;
  inputValue: string;
  onInputChange: (val: string) => void;
  currentYear: number;
  yearRange: [number, number];
  onYearRangeChange: (val: [number, number]) => void;
  provider: string;
  onProviderChange: (val: string) => void;
  language: string;
  onLanguageChange: (val: string) => void;
  genre: string;
  onGenreChange: (val: string) => void;
  status: string;
  onStatusChange: (val: string) => void;
  minRating: string;
  onMinRatingChange: (val: string) => void;
  maturity: string;
  onMaturityChange: (val: string) => void;
  onClearFilters: () => void;
}

/**
 * Sticky top bar on the Filter page containing back navigation, media-type switcher,
 * random pick trigger, and the collapsible multi-criteria filter drawer.
 */
export function FilterHeaderBar({
  onBack,
  type,
  onTypeChange,
  pickIds,
  pickMediaType,
  showFilters,
  onToggleFilters,
  activeFilterCount,
  inputValue,
  onInputChange,
  currentYear,
  yearRange,
  onYearRangeChange,
  provider,
  onProviderChange,
  language,
  onLanguageChange,
  genre,
  onGenreChange,
  status,
  onStatusChange,
  minRating,
  onMinRatingChange,
  maturity,
  onMaturityChange,
  onClearFilters,
}: FilterHeaderBarProps) {
  const languageOptions = useMemo(() => getLanguageOptions(type), [type]);
  const genreOptions = useMemo(() => getGenreOptions(type), [type]);
  const maturityOptions = useMemo(() => getMaturityOptions(type), [type]);

  const filterToggleHighlight = showFilters || activeFilterCount > 0;

  return (
    <div className="sticky top-0 z-40 bg-[#050505]/90 backdrop-blur-xl border-b border-zinc-800/80 shadow-[0_10px_30px_rgba(0,0,0,0.7)]">
      <div className="max-w-7xl mx-auto px-4 py-3 sm:py-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          {/* Row 1 on Mobile: Back + Title + Mobile Actions */}
          <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                onClick={onBack}
                aria-label="Back to Discover"
                className="group flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900/90 border border-zinc-800/90 text-zinc-400 hover:text-white hover:border-[#2dd4bf]/50 hover:bg-zinc-850 hover:shadow-[0_0_15px_rgba(45,212,191,0.18)] active:scale-95 transition-all duration-200 cursor-pointer shrink-0"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:-translate-x-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>

              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">Filter</h1>
            </div>

            <div className="flex sm:hidden items-center gap-2 shrink-0">
              <RandomPickButton ids={pickIds} mediaType={pickMediaType} />
              <button
                type="button"
                onClick={onToggleFilters}
                className={`cursor-pointer flex items-center gap-1.5 text-xs font-black px-3 py-1.5 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm transition-all duration-200 active:scale-95 outline-none focus:outline-none focus:ring-0 ${
                  filterToggleHighlight
                    ? "bg-gradient-to-r from-[#2dd4bf] to-[#14b8a6] text-black shadow-[0_0_20px_rgba(45,212,191,0.35)] border border-[#2dd4bf]"
                    : "bg-zinc-900/90 hover:bg-zinc-850 text-zinc-300 hover:text-white border border-zinc-800 hover:border-[#2dd4bf]/40"
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none bg-black text-[#2dd4bf]">
                    {activeFilterCount}
                  </span>
                )}
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-3.5 w-3.5 transition-transform duration-200 ${showFilters ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>
          </div>

          {/* Row 2 on Mobile / Right Side on Desktop */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <div className="grid grid-cols-3 sm:flex w-full sm:w-auto bg-zinc-950/90 p-1 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm border border-zinc-800/90 shadow-inner backdrop-blur-md">
              {MEDIA_TYPE_TABS.map((tab) => {
                const isSelected = type === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    className={`cursor-pointer whitespace-nowrap px-3 sm:px-3.5 py-1.5 text-xs transition-colors duration-150 outline-none focus:outline-none focus:ring-0 rounded-tl-lg rounded-br-lg rounded-tr-xs rounded-bl-xs ${
                      isSelected
                        ? "bg-zinc-850 text-white shadow-[0_0_12px_rgba(45,212,191,0.2)] border border-[#2dd4bf]/50 font-black"
                        : "border border-transparent text-zinc-400 hover:text-zinc-200 font-semibold"
                    }`}
                    onClick={() => onTypeChange(tab.value)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:flex items-center gap-2.5 shrink-0">
              <RandomPickButton ids={pickIds} mediaType={pickMediaType} />

              <button
                type="button"
                onClick={onToggleFilters}
                className={`cursor-pointer flex items-center gap-2 text-xs font-black px-3.5 py-2 sm:px-4 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm transition-all duration-200 active:scale-95 outline-none focus:outline-none focus:ring-0 ${
                  filterToggleHighlight
                    ? "bg-gradient-to-r from-[#2dd4bf] to-[#14b8a6] text-black shadow-[0_0_20px_rgba(45,212,191,0.35)] border border-[#2dd4bf]"
                    : "bg-zinc-900/90 hover:bg-zinc-850 text-zinc-300 hover:text-white border border-zinc-800 hover:border-[#2dd4bf]/40 hover:shadow-[0_0_15px_rgba(45,212,191,0.12)]"
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                      filterToggleHighlight ? "bg-black text-[#2dd4bf]" : "bg-[#2dd4bf] text-black"
                    }`}
                  >
                    {activeFilterCount}
                  </span>
                )}
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-3.5 w-3.5 transition-transform duration-200 ${showFilters ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Filter Grid */}
        {showFilters && (
          <div className="pt-3.5 border-t border-zinc-800/60 mt-3.5 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="mb-3.5 w-full sm:max-w-xs relative flex items-center">
              <div className="group relative w-full flex items-center bg-black border border-zinc-800/80 focus-within:border-[#2dd4bf]/70 focus-within:shadow-[0_0_15px_rgba(45,212,191,0.15)] rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm transition-all duration-300">
                <div className="absolute inset-y-0 left-2.5 sm:left-3 flex items-center pointer-events-none text-zinc-500 group-focus-within:text-[#2dd4bf] transition-colors duration-200">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder={`Search ${type === "tv" ? "TV shows" : type === "movie" ? "movies" : "anime"}...`}
                  value={inputValue}
                  onChange={(e) => onInputChange(e.target.value)}
                  className="w-full bg-transparent text-white py-1.5 sm:py-2 pl-8 sm:pl-9 pr-8 focus:outline-none text-xs sm:text-sm placeholder:text-zinc-500 font-medium"
                />
                {inputValue.length > 0 && (
                  <div className="absolute inset-y-0 right-1 flex items-center">
                    <button
                      onClick={() => onInputChange("")}
                      className="p-1 text-zinc-500 hover:text-white rounded-lg active:scale-95 transition-all cursor-pointer"
                      title="Clear search"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 sm:gap-3">
              <FilterDropdown
                value={provider}
                onChange={onProviderChange}
                options={PLATFORM_OPTIONS}
                icon={
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                }
              />

              <FilterDropdown
                value={language}
                onChange={onLanguageChange}
                options={languageOptions}
                icon={
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                  </svg>
                }
              />

              <FilterDropdown
                value={genre}
                onChange={onGenreChange}
                options={genreOptions}
                icon={
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                  </svg>
                }
              />

              <FilterSliderDropdown
                label={
                  yearRange[0] === 1900 && yearRange[1] === currentYear
                    ? "Any Era"
                    : `${yearRange[0]} - ${yearRange[1]}`
                }
                isActive={yearRange[0] > 1900 || yearRange[1] < currentYear}
                icon={
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                }
              >
                <div className="w-full px-1 py-2">
                  <div className="flex items-center gap-2 mb-4">
                    <svg className="h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-xs font-semibold text-zinc-300">Release Era</span>
                  </div>
                  <DualRangeSlider
                    min={1900}
                    max={currentYear}
                    value={yearRange}
                    onChange={onYearRangeChange}
                  />
                </div>
              </FilterSliderDropdown>

              {(type === "tv" || type === "anime") && (
                <FilterDropdown
                  value={status}
                  onChange={onStatusChange}
                  options={STATUS_OPTIONS}
                  icon={
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  }
                />
              )}

              <FilterDropdown
                value={minRating}
                onChange={onMinRatingChange}
                options={RATING_OPTIONS}
                activeCondition={(val) => val !== "0" && val !== ""}
                icon={
                  <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                }
              />

              <FilterDropdown
                value={maturity}
                onChange={onMaturityChange}
                options={maturityOptions}
                icon={
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                }
              />

              {activeFilterCount > 0 && (
                <div className="col-span-2 sm:col-span-3 md:col-span-3 lg:col-span-6 xl:col-span-7 flex items-center justify-between pt-2.5 border-t border-zinc-800/60 mt-1">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span className="w-2 h-2 rounded-full bg-[#2dd4bf] shadow-[0_0_8px_#2dd4bf]" />
                    <span>
                      <strong className="text-white font-bold">{activeFilterCount}</strong> active{" "}
                      {activeFilterCount === 1 ? "filter" : "filters"} applied
                    </span>
                  </div>
                  <button
                    onClick={onClearFilters}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-red-400 hover:text-red-300 py-1.5 px-3 rounded-tl-lg rounded-br-lg rounded-tr-xs rounded-bl-xs bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 hover:border-red-500/40 shadow-[0_0_12px_rgba(239,68,68,0.12)] active:scale-95 transition-all cursor-pointer"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Clear All Filters
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
