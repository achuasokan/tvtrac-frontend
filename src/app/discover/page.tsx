"use client";

import { useRouter } from "next/navigation";
import {
  DISCOVER_PLATFORMS,
  DISCOVER_THEMES,
  GENRE_NAMES,
  INVERT_STUDIO_LOGOS,
  TOP_STUDIOS,
} from "@/features/discover/data/discoverCatalog";
import { useDiscoverPage } from "@/features/discover/hooks/useDiscoverPage";
import { DiscoverCarousel } from "@/features/discover/components/DiscoverCarousel";
import {
  DiscoverPersonCard,
  DiscoverPosterCard,
  DiscoverUpcomingCard,
} from "@/features/discover/components/DiscoverCards";
import { DiscoverSearchHeader } from "@/features/discover/components/DiscoverSearchHeader";
import { WatchedSeedModal } from "@/features/discover/components/WatchedSeedModal";

export default function DiscoverPage() {
  const router = useRouter();
  const {
    user,
    isAuthLoading,
    urlQuery,
    inputValue,
    setInputValue,
    searchResults,
    isSearchLoading,
    hasMore,
    isLoadingMore,
    handleLoadMore,
    togglingId,
    isInWatchlist,
    handleToggleWatchlist,
    trendingData,
    isTrendingLoading,
    trendingPeople,
    isTrendingPeopleLoading,
    upcomingItems,
    isUpcomingLoading,
    watchedSeeds,
    activeSeed,
    setSelectedSeedKey,
    isWatchedModalOpen,
    setIsWatchedModalOpen,
    becauseYouWatchedItems,
    isBecauseYouWatchedLoading,
    flagshipFranchises,
    genreImages,
    studioLogos,
    recentSearches,
    addRecentSearch,
    handleRemoveRecentSearch,
    handleClearRecentSearches,
    handleSelectRecentSearch,
  } = useDiscoverPage();

  if (isAuthLoading || !user) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen bg-[#050505]">
        <div className="h-8 w-8 rounded-full border-4 border-zinc-800 border-t-white animate-spin" />
      </div>
    );
  }

  const navigateToTitle = (item: { media_type: string; id: number }) => {
    if (urlQuery.trim()) {
      addRecentSearch(urlQuery.trim());
    }
    router.push(`/title/${item.media_type}/${item.id}`);
  };

  const navigateToPerson = (personId: number) => {
    if (urlQuery.trim()) {
      addRecentSearch(urlQuery.trim());
    }
    router.push(`/person/${personId}`);
  };

  const peopleResults = searchResults.filter((item) => item.media_type === "person");
  const mediaResults = searchResults.filter((item) => item.media_type !== "person");
  const trendingSeries = (trendingData || []).filter((item) => item.media_type === "tv");
  const trendingMovies = (trendingData || []).filter((item) => item.media_type === "movie");

  return (
    <main className="flex-1 flex flex-col relative min-h-screen bg-[#050505] text-white pb-24 font-sans">
      <DiscoverSearchHeader
        urlQuery={urlQuery}
        inputValue={inputValue}
        onInputChange={setInputValue}
        recentSearches={recentSearches}
        trendingData={trendingData}
        onSelectRecentSearch={handleSelectRecentSearch}
        onRemoveRecentSearch={handleRemoveRecentSearch}
        onClearRecentSearches={handleClearRecentSearches}
        onOpenAdvancedFilters={() => router.push("/discover/filter")}
      />

      <div className="w-full max-w-5xl mx-auto px-4 mt-2">
        {/* Platforms Section */}
        {!urlQuery.trim() && (
          <div className="mb-10">
            <DiscoverCarousel
              headerClassName="mb-6"
              trackClassName="flex items-center overflow-x-auto gap-4 pt-3 pb-4 -mx-4 px-4 sm:mx-0 sm:px-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
              title={
                <h3 className="text-xs sm:text-sm font-semibold text-zinc-400 uppercase tracking-[0.12em]">
                  Browse by Platform
                </h3>
              }
            >
              {DISCOVER_PLATFORMS.map((platform) => (
                <button
                  key={platform.id}
                  onClick={() =>
                    router.push(
                      `/discover/network/${platform.id}?name=${encodeURIComponent(platform.name)}`
                    )
                  }
                  className="flex-shrink-0 relative w-24 h-24 rounded-full overflow-hidden group hover:scale-105 transition-transform duration-300 border border-zinc-800/80 shadow-lg cursor-pointer bg-zinc-900"
                >
                  <img
                    src={`https://image.tmdb.org/t/p/w200${platform.logoPath}`}
                    className="absolute inset-0 w-full h-full object-cover filter blur-xl opacity-60 group-hover:opacity-90 transition-opacity duration-300 scale-150 bg-black"
                    alt=""
                  />
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-transparent transition-colors duration-300 rounded-full" />
                  <div className="absolute inset-0 flex items-center justify-center z-10">
                    <img
                      src={`https://image.tmdb.org/t/p/w200${platform.logoPath}`}
                      className="w-14 h-14 rounded-full shadow-2xl border border-white/10 group-hover:scale-110 transition-transform duration-300 object-cover bg-black"
                      alt={platform.name}
                    />
                  </div>
                </button>
              ))}
            </DiscoverCarousel>
          </div>
        )}

        {urlQuery.trim() && (
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white">
              Search Results
            </h2>
          </div>
        )}

        {(urlQuery.trim() ? isSearchLoading : isTrendingLoading) ? (
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
            {[...Array(12)].map((_, i) => (
              <div key={i} className="flex flex-col gap-2 animate-pulse">
                <div className="relative aspect-[2/3] w-full rounded-xl bg-zinc-800 shadow-lg" />
                <div>
                  <div className="h-4 bg-zinc-800 rounded w-3/4 mb-1.5 mt-1" />
                  <div className="h-3 bg-zinc-800 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : (urlQuery.trim() ? searchResults : trendingData || []).length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-zinc-700 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-xl font-bold text-white mb-2">No results found</h3>
            <p className="text-zinc-500">We couldn&apos;t find anything matching &quot;{urlQuery}&quot;.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            {urlQuery.trim() ? (
              <div className="flex flex-col gap-8">
                {peopleResults.length > 0 && (
                  <DiscoverCarousel
                    storageKey="discover-search-people"
                    title={
                      <h3 className="text-base sm:text-lg font-bold text-zinc-200 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 text-[#2dd4bf]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        <span>People</span>
                        <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-zinc-800/80 text-zinc-400 border border-zinc-700/50">
                          {peopleResults.length}
                        </span>
                      </h3>
                    }
                  >
                    {peopleResults.map((person) => (
                      <DiscoverPersonCard
                        key={`person-${person.id}`}
                        person={person}
                        showRole
                        onSelect={() => navigateToPerson(person.id)}
                      />
                    ))}
                  </DiscoverCarousel>
                )}

                {mediaResults.length > 0 && (
                  <div>
                    {peopleResults.length > 0 && (
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-base sm:text-lg font-bold text-zinc-200 flex items-center gap-2">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                          </svg>
                          <span>Titles</span>
                          <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-zinc-800/80 text-zinc-400 border border-zinc-700/50">
                            {mediaResults.length}
                          </span>
                        </h3>
                      </div>
                    )}

                    <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
                      {mediaResults.map((item, idx) => (
                        <DiscoverPosterCard
                          key={`${item.media_type}-${item.id}`}
                          item={item}
                          index={idx}
                          showMediaBadge
                          isAdded={isInWatchlist(item)}
                          isToggling={togglingId === item.id}
                          onSelect={() => navigateToTitle(item)}
                          onToggleWatchlist={(e) => handleToggleWatchlist(e, item)}
                        />
                      ))}

                      {hasMore && (
                        <div
                          onClick={handleLoadMore}
                          className={`group cursor-pointer flex flex-col items-center justify-center gap-3 aspect-[2/3] w-full rounded-xl bg-zinc-900 border border-zinc-800/50 shadow-lg hover:bg-zinc-800 hover:border-zinc-500 transition-all duration-300 ${
                            isLoadingMore ? "pointer-events-none opacity-80" : ""
                          }`}
                        >
                          {isLoadingMore ? (
                            <div className="w-8 h-8 border-4 border-zinc-700 border-t-white rounded-full animate-spin" />
                          ) : (
                            <>
                              <div className="w-12 h-12 rounded-full bg-zinc-800 group-hover:bg-zinc-700 flex items-center justify-center transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-zinc-400 group-hover:text-white transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                                </svg>
                              </div>
                              <span className="text-xs sm:text-sm font-bold text-zinc-400 group-hover:text-white transition-colors">
                                Load More
                              </span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                {trendingSeries.length > 0 && (
                  <div>
                    <div className="flex items-center mb-4">
                      <button
                        type="button"
                        onClick={() => router.push("/discover/tv")}
                        className="group/heading inline-flex items-center text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white cursor-pointer"
                      >
                        <span>Trending Series</span>
                        <span className="hidden sm:inline-block max-w-0 opacity-0 group-hover/heading:max-w-[70px] group-hover/heading:opacity-100 group-hover/heading:pl-2.5 overflow-hidden whitespace-nowrap text-xs font-semibold tracking-normal text-[#2dd4bf] transition-all duration-300 ease-out">
                          See all
                        </span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="ml-1.5 h-4 w-4 sm:h-[18px] sm:w-[18px] text-zinc-400 group-hover/heading:text-[#2dd4bf] group-hover/heading:translate-x-0.5 transition-all duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
                      {trendingSeries.slice(0, 6).map((item, idx) => (
                        <DiscoverPosterCard
                          key={`${item.media_type}-${item.id}`}
                          item={item}
                          index={idx}
                          showMediaBadge={false}
                          isAdded={isInWatchlist(item)}
                          isToggling={togglingId === item.id}
                          onSelect={() => navigateToTitle(item)}
                          onToggleWatchlist={(e) => handleToggleWatchlist(e, item)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {trendingMovies.length > 0 && (
                  <div>
                    <div className="flex items-center mb-4">
                      <button
                        type="button"
                        onClick={() => router.push("/discover/movies")}
                        className="group/heading inline-flex items-center text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white cursor-pointer"
                      >
                        <span>Trending Movies</span>
                        <span className="hidden sm:inline-block max-w-0 opacity-0 group-hover/heading:max-w-[70px] group-hover/heading:opacity-100 group-hover/heading:pl-2.5 overflow-hidden whitespace-nowrap text-xs font-semibold tracking-normal text-[#2dd4bf] transition-all duration-300 ease-out">
                          See all
                        </span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="ml-1.5 h-4 w-4 sm:h-[18px] sm:w-[18px] text-zinc-400 group-hover/heading:text-[#2dd4bf] group-hover/heading:translate-x-0.5 transition-all duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
                      {trendingMovies.slice(0, 6).map((item, idx) => (
                        <DiscoverPosterCard
                          key={`${item.media_type}-${item.id}`}
                          item={item}
                          index={idx}
                          showMediaBadge={false}
                          isAdded={isInWatchlist(item)}
                          isToggling={togglingId === item.id}
                          onSelect={() => navigateToTitle(item)}
                          onToggleWatchlist={(e) => handleToggleWatchlist(e, item)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {!urlQuery.trim() && (
              <div className="mt-10 mb-10 space-y-10">
                {/* Because You Watched */}
                {activeSeed && (isBecauseYouWatchedLoading || becauseYouWatchedItems.length > 0) && (
                  <DiscoverCarousel
                    storageKey="discover-because-watched"
                    title={
                      <h3 className="relative z-30 text-[15px] sm:text-xl font-semibold tracking-[-0.02em] text-white flex items-center gap-1.5 min-w-0 flex-nowrap">
                        <span className="shrink-0">Because you watched</span>
                        <div className="relative inline-flex min-w-0">
                          <button
                            type="button"
                            onClick={() => setIsWatchedModalOpen((prev) => !prev)}
                            className="inline-flex items-center gap-1 min-w-0 max-w-full text-[#2dd4bf] hover:text-[#5eead4] transition-colors cursor-pointer group/seed"
                          >
                            <span className="underline underline-offset-4 decoration-[#2dd4bf]/60 group-hover/seed:decoration-[#5eead4] truncate">
                              {activeSeed.title}
                            </span>
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className={`h-4 w-4 text-[#2dd4bf]/80 group-hover/seed:text-[#5eead4] transition-transform duration-200 shrink-0 ${
                                isWatchedModalOpen ? "sm:rotate-180" : ""
                              }`}
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>

                          {isWatchedModalOpen && (
                            <>
                              <div
                                className="hidden sm:block fixed inset-0 z-40"
                                onClick={() => setIsWatchedModalOpen(false)}
                              />
                              <div className="hidden sm:block absolute left-0 top-full mt-2 w-64 max-h-72 overflow-y-auto bg-zinc-950/85 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.9)] p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                                {watchedSeeds.map((seed) => {
                                  const isSelected = activeSeed.key === seed.key;
                                  return (
                                    <button
                                      key={seed.key}
                                      type="button"
                                      onClick={() => {
                                        setSelectedSeedKey(seed.key);
                                        setIsWatchedModalOpen(false);
                                      }}
                                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-sm transition-colors cursor-pointer ${
                                        isSelected
                                          ? "text-white font-bold bg-white/10"
                                          : "text-zinc-300 hover:text-white hover:bg-white/[0.06] font-medium"
                                      }`}
                                    >
                                      <span className="truncate">{seed.title}</span>
                                      {isSelected && (
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white shrink-0" viewBox="0 0 20 20" fill="currentColor">
                                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                        </svg>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </div>
                      </h3>
                    }
                  >
                    {isBecauseYouWatchedLoading
                      ? [...Array(6)].map((_, i) => (
                          <div key={i} className="w-[31%] sm:w-[155px] shrink-0 snap-start animate-pulse">
                            <div className="aspect-[2/3] w-full rounded-xl bg-zinc-800" />
                            <div className="h-3.5 bg-zinc-800 rounded w-3/4 mt-2" />
                          </div>
                        ))
                      : becauseYouWatchedItems.map((item, idx) => (
                          <div key={`rec-${item.media_type}-${item.id}`} className="w-[31%] sm:w-[155px] shrink-0 snap-start">
                            <DiscoverPosterCard
                              item={item}
                              index={idx}
                              showMediaBadge={false}
                              isAdded={isInWatchlist(item)}
                              isToggling={togglingId === item.id}
                              onSelect={() => navigateToTitle(item)}
                              onToggleWatchlist={(e) => handleToggleWatchlist(e, item)}
                            />
                          </div>
                        ))}
                  </DiscoverCarousel>
                )}

                {/* Upcoming */}
                {(isUpcomingLoading || upcomingItems.length > 0) && (
                  <DiscoverCarousel
                    storageKey="discover-upcoming"
                    title={
                      <button
                        type="button"
                        onClick={() => router.push("/discover/upcoming")}
                        className="group/heading inline-flex items-center py-1.5 -my-1.5 pr-3 text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white active:opacity-80 transition-opacity cursor-pointer"
                      >
                        <span>Upcoming</span>
                        <span className="hidden sm:inline-block max-w-0 opacity-0 group-hover/heading:max-w-[70px] group-hover/heading:opacity-100 group-hover/heading:pl-2.5 overflow-hidden whitespace-nowrap text-xs font-semibold tracking-normal text-[#2dd4bf] transition-all duration-300 ease-out">
                          See all
                        </span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="ml-1.5 h-4 w-4 sm:h-[18px] sm:w-[18px] text-zinc-400 group-hover/heading:text-[#2dd4bf] group-active/heading:text-[#2dd4bf] group-hover/heading:translate-x-0.5 group-active/heading:translate-x-0.5 transition-all duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    }
                  >
                    {isUpcomingLoading
                      ? [...Array(6)].map((_, i) => (
                          <div key={`upcoming-skel-${i}`} className="w-[31%] sm:w-[155px] shrink-0 snap-start animate-pulse">
                            <div className="aspect-[2/3] w-full rounded-xl bg-zinc-800" />
                            <div className="h-3.5 bg-zinc-800 rounded w-3/4 mt-2" />
                            <div className="h-2.5 bg-zinc-800/70 rounded w-1/3 mt-1.5" />
                          </div>
                        ))
                      : upcomingItems.map((item) => (
                          <DiscoverUpcomingCard
                            key={`upcoming-${item.media_type}-${item.id}`}
                            item={item}
                            isAdded={isInWatchlist(item)}
                            isToggling={togglingId === item.id}
                            onSelect={() => navigateToTitle(item)}
                            onToggleWatchlist={(e) => handleToggleWatchlist(e, item)}
                          />
                        ))}
                  </DiscoverCarousel>
                )}

                {/* Genres */}
                <DiscoverCarousel
                  storageKey="discover-genres"
                  title={
                    <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white">
                      Explore by Genre
                    </h3>
                  }
                >
                  <div className="contents [&:has(button:hover)_button:not(:hover)]:opacity-40 transition-all">
                    {GENRE_NAMES.map((name) => (
                      <button
                        key={name}
                        onClick={() => router.push(`/discover/genre/${encodeURIComponent(name)}`)}
                        className="cursor-pointer flex-shrink-0 snap-start w-32 sm:w-40 relative h-16 sm:h-20 rounded-xl bg-zinc-900 overflow-hidden flex items-center justify-center shadow transition-all duration-300 border border-zinc-800/80"
                      >
                        {genreImages[name] && (
                          <img
                            src={genreImages[name]}
                            alt={name}
                            className="absolute inset-0 w-full h-full object-cover opacity-60 transition-all duration-500"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-80 transition-opacity duration-300" />
                        <span className="relative z-10 font-bold text-[13px] sm:text-sm tracking-wide text-zinc-100 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] transition-transform duration-300">
                          {name}
                        </span>
                      </button>
                    ))}
                  </div>
                </DiscoverCarousel>

                {/* Themes */}
                <DiscoverCarousel
                  storageKey="discover-themes"
                  title={
                    <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white">
                      Explore by Theme
                    </h3>
                  }
                >
                  <div className="contents [&:has(button:hover)_button:not(:hover)]:opacity-40 transition-all">
                    {DISCOVER_THEMES.map((theme) => (
                      <button
                        key={theme.id}
                        onClick={() =>
                          router.push(`/discover/theme/${theme.id}/${encodeURIComponent(theme.name)}`)
                        }
                        className="group/theme cursor-pointer flex-shrink-0 snap-start w-40 sm:w-48 relative h-[84px] sm:h-24 rounded-xl bg-zinc-900 overflow-hidden flex items-end justify-start p-3 text-left shadow-md transition-all duration-300 border border-zinc-800/80 hover:border-white/25"
                      >
                        {genreImages[theme.name] && (
                          <img
                            src={genreImages[theme.name]}
                            alt={theme.name}
                            className="absolute inset-0 w-full h-full object-cover opacity-75 group-hover/theme:opacity-90 group-hover/theme:scale-105 transition-all duration-500"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/10 transition-opacity duration-300" />
                        <span className="relative z-10 font-semibold text-xs sm:text-[13px] leading-snug tracking-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                          {theme.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </DiscoverCarousel>

                {/* Franchises / Universes */}
                <DiscoverCarousel
                  storageKey="discover-franchises"
                  title={
                    <button
                      type="button"
                      onClick={() => router.push("/discover/franchises")}
                      className="group/heading inline-flex items-center py-1.5 -my-1.5 pr-3 text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white active:opacity-80 transition-opacity cursor-pointer"
                    >
                      <span>Explore by Universe &amp; Franchise</span>
                      <span className="hidden sm:inline-block max-w-0 opacity-0 group-hover/heading:max-w-[70px] group-hover/heading:opacity-100 group-hover/heading:pl-2.5 overflow-hidden whitespace-nowrap text-xs font-semibold tracking-normal text-[#2dd4bf] transition-all duration-300 ease-out">
                        See all
                      </span>
                      <svg xmlns="http://www.w3.org/2000/svg" className="ml-1.5 h-4 w-4 sm:h-[18px] sm:w-[18px] text-zinc-400 group-hover/heading:text-[#2dd4bf] group-active/heading:text-[#2dd4bf] group-hover/heading:translate-x-0.5 group-active/heading:translate-x-0.5 transition-all duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  }
                >
                  <div className="contents [&:has(button:hover)_button:not(:hover)]:opacity-40 transition-all">
                    {flagshipFranchises.map((franchise) => (
                      <button
                        key={franchise.name}
                        onClick={() =>
                          router.push(
                            `/discover/franchise/${franchise.type}/${franchise.id}/${encodeURIComponent(
                              franchise.name
                            )}`
                          )
                        }
                        className="cursor-pointer flex-shrink-0 snap-start w-32 sm:w-40 relative h-16 sm:h-20 rounded-2xl bg-zinc-900 overflow-hidden flex items-center justify-center shadow-lg transition-all duration-300 border border-zinc-800/80"
                      >
                        {genreImages[franchise.name] && (
                          <img
                            src={genreImages[franchise.name]}
                            alt={franchise.name}
                            className="absolute inset-0 w-full h-full object-cover opacity-70 transition-all duration-700"
                          />
                        )}
                        <div className="absolute inset-0 bg-black/30 transition-colors duration-300" />
                        <span className="relative z-10 font-black text-[13px] sm:text-[15px] tracking-wide uppercase text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)] transition-transform duration-300">
                          {franchise.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </DiscoverCarousel>

                {/* Top Studios */}
                <DiscoverCarousel
                  storageKey="discover-studios"
                  title={
                    <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white mb-2">
                      Top Studios
                    </h3>
                  }
                >
                  <div className="contents [&:has(button:hover)_button:not(:hover)]:opacity-40 transition-all">
                    {TOP_STUDIOS.map((studio) => {
                      const shouldInvert = INVERT_STUDIO_LOGOS.includes(studio.name);
                      return (
                        <button
                          key={studio.name}
                          onClick={() =>
                            router.push(
                              `/discover/studio/${studio.id}/${encodeURIComponent(studio.name)}`
                            )
                          }
                          className="cursor-pointer flex-shrink-0 snap-start relative flex items-center justify-center w-32 sm:w-40 h-16 sm:h-20 rounded-xl bg-gradient-to-br from-zinc-800/80 to-zinc-950 border border-zinc-700/50 transition-all duration-500 shadow-xl overflow-hidden"
                          aria-label={studio.name}
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 transition-opacity duration-500" />
                          {studioLogos[studio.name] === "error" ? (
                            <span className="font-bold text-xl text-zinc-500">
                              {studio.name.charAt(0)}
                            </span>
                          ) : studioLogos[studio.name] ? (
                            <img
                              src={studioLogos[studio.name]}
                              alt={studio.name}
                              className={`relative z-10 w-[75%] h-[65%] object-contain drop-shadow-lg ${
                                shouldInvert ? "brightness-0 invert" : ""
                              }`}
                            />
                          ) : (
                            <div className="w-5 h-5 rounded-full border-2 border-zinc-600 border-t-zinc-300 animate-spin opacity-50" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </DiscoverCarousel>

                {/* Trending Actors & Directors */}
                {(isTrendingPeopleLoading || trendingPeople.length > 0) && (
                  <DiscoverCarousel
                    storageKey="discover-trending-people"
                    title={
                      <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white">
                        Trending Actors &amp; Directors
                      </h3>
                    }
                  >
                    {isTrendingPeopleLoading
                      ? [...Array(8)].map((_, i) => (
                          <div
                            key={`person-skel-${i}`}
                            className="shrink-0 w-24 sm:w-28 md:w-32 flex flex-col items-center pt-2.5 pb-1 px-1 animate-pulse"
                          >
                            <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full bg-zinc-800 mb-2.5" />
                            <div className="h-3.5 w-16 bg-zinc-800 rounded mb-1" />
                            <div className="h-2.5 w-10 bg-zinc-800/70 rounded" />
                          </div>
                        ))
                      : trendingPeople.map((person) => (
                          <DiscoverPersonCard
                            key={`person-${person.id}`}
                            person={person}
                            showRole={false}
                            onSelect={() => navigateToPerson(person.id)}
                          />
                        ))}
                  </DiscoverCarousel>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <WatchedSeedModal
        isOpen={isWatchedModalOpen}
        watchedSeeds={watchedSeeds}
        activeSeedKey={activeSeed?.key || null}
        onSelectSeed={setSelectedSeedKey}
        onClose={() => setIsWatchedModalOpen(false)}
      />
    </main>
  );
}
