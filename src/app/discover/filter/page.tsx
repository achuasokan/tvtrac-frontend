"use client";

import { useRouter } from "next/navigation";
import { FilterHeaderBar } from "@/features/filter/components/FilterHeaderBar";
import { FilterResultsGrid } from "@/features/filter/components/FilterResultsGrid";
import { useFilterPage } from "@/features/filter/hooks/useFilterPage";

/**
 * Advanced Discover Filter page composing the filter state hook, collapsible header controls,
 * and infinite-scroll results grid.
 */
export default function AdvancedFilterPage() {
  const router = useRouter();
  const {
    user,
    isAuthLoading,
    currentYear,
    type,
    handleTypeChange,
    yearRange,
    setYearRange,
    genre,
    setGenre,
    language,
    setLanguage,
    provider,
    setProvider,
    status,
    setStatus,
    minRating,
    setMinRating,
    maturity,
    setMaturity,
    showFilters,
    setShowFilters,
    inputValue,
    setInputValue,
    activeFilterCount,
    handleClearFilters,
    results,
    pickIds,
    pickMediaType,
    hasNextPage,
    isFetchingMore,
    fetchNextPage,
    isLoading,
    errorMsg,
    refetch,
    togglingId,
    handleToggleWatchlist,
  } = useFilterPage();

  if (isAuthLoading || !user) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen bg-[#050505]">
        <div className="h-8 w-8 rounded-full border-4 border-zinc-800 border-t-white animate-spin" />
      </div>
    );
  }

  return (
    <main className="flex-1 flex flex-col relative min-h-screen bg-[#050505] text-white font-sans pb-24">
      <FilterHeaderBar
        onBack={() => router.push("/discover")}
        type={type}
        onTypeChange={handleTypeChange}
        pickIds={pickIds}
        pickMediaType={pickMediaType}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters((prev) => !prev)}
        activeFilterCount={activeFilterCount}
        inputValue={inputValue}
        onInputChange={setInputValue}
        currentYear={currentYear}
        yearRange={yearRange}
        onYearRangeChange={setYearRange}
        provider={provider}
        onProviderChange={setProvider}
        language={language}
        onLanguageChange={setLanguage}
        genre={genre}
        onGenreChange={setGenre}
        status={status}
        onStatusChange={setStatus}
        minRating={minRating}
        onMinRatingChange={setMinRating}
        maturity={maturity}
        onMaturityChange={setMaturity}
        onClearFilters={handleClearFilters}
      />

      <FilterResultsGrid
        results={results}
        isLoading={isLoading}
        errorMsg={errorMsg}
        hasNextPage={hasNextPage}
        isFetchingMore={isFetchingMore}
        onLoadMore={() => fetchNextPage()}
        onRetry={() => refetch()}
        onSelectItem={(item) => router.push(`/title/${item.media_type}/${item.id}`)}
        watchlistShows={user.watchlistShows || []}
        watchlistMovies={user.watchlistMovies || []}
        togglingId={togglingId}
        onToggleWatchlist={handleToggleWatchlist}
      />
    </main>
  );
}
