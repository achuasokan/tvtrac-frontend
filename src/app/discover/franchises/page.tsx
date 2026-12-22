"use client";

import { useState, useMemo, useEffect, useLayoutEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { useRouter } from "next/navigation";
import { useQueries } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Calendar, Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { InfiniteScroll } from "@/components/ui/InfiniteScroll";
import {
  FRANCHISES,
  FRANCHISE_CATEGORIES,
  FranchiseCategory,
  FranchiseSize,
} from "@/features/discover/data/franchises";
import {
  fetchFranchiseMeta,
  franchiseMetaQueryKey,
} from "@/features/discover/utils/franchiseMeta";
import { RandomFranchisePickButton } from "@/features/discover/components/RandomFranchisePickButton";

const BATCH_SIZE = 24;

type SortOption = "featured" | "az" | "za";
type SizeFilter = "all" | FranchiseSize;

const SORT_OPTIONS: readonly { value: SortOption; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "az", label: "A–Z" },
  { value: "za", label: "Z–A" },
];

const SIZE_OPTIONS: readonly { value: SizeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "short", label: "2–3 Movies" },
  { value: "long", label: "4+ Movies" },
];

export default function FranchisesDirectoryPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useSelector((state: RootState) => state.auth);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"All" | FranchiseCategory>("All");
  const [sizeFilter, setSizeFilter] = useState<SizeFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(BATCH_SIZE);
  const hasInitializedUrlRef = useRef(false);
  const filterMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFilterMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(event.target as Node)) {
        setIsFilterMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsFilterMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFilterMenuOpen]);

  // Restore search, category, saga size, sort & loaded batch limit from URL before paint
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q") || "";
    const cat = params.get("category") || "All";
    const size = params.get("size") || "all";
    const sort = params.get("sort") || "featured";
    const limitParam = parseInt(params.get("limit") || "", 10);

    if (q) setSearch(q);
    if (FRANCHISE_CATEGORIES.includes(cat as "All" | FranchiseCategory)) {
      setSelectedCategory(cat as "All" | FranchiseCategory);
    }
    if (size === "short" || size === "long") {
      setSizeFilter(size);
    }
    if (sort === "az" || sort === "za") {
      setSortBy(sort);
    }
    if (!Number.isNaN(limitParam) && limitParam >= BATCH_SIZE) {
      setVisibleLimit(limitParam);
    }
    hasInitializedUrlRef.current = true;
  }, []);

  // Sync filters, sort & loaded batch limit to URL
  useEffect(() => {
    if (!hasInitializedUrlRef.current || typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (selectedCategory !== "All") params.set("category", selectedCategory);
    if (sizeFilter !== "all") params.set("size", sizeFilter);
    if (sortBy !== "featured") params.set("sort", sortBy);
    if (visibleLimit > BATCH_SIZE) params.set("limit", String(visibleLimit));

    const qs = params.toString() ? `?${params.toString()}` : "";
    if (window.location.search !== qs) {
      window.history.replaceState(null, "", `${window.location.pathname}${qs}`);
    }
  }, [search, selectedCategory, sizeFilter, sortBy, visibleLimit]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setVisibleLimit(BATCH_SIZE);
  };

  const handleCategoryChange = (cat: "All" | FranchiseCategory) => {
    setSelectedCategory(cat);
    setVisibleLimit(BATCH_SIZE);
  };

  const handleSizeChange = (nextSize: SizeFilter) => {
    setSizeFilter(nextSize);
    setVisibleLimit(BATCH_SIZE);
  };

  const handleSortChange = (nextSort: SortOption) => {
    setSortBy(nextSort);
    setIsFilterMenuOpen(false);
    setVisibleLimit(BATCH_SIZE);
  };

  const filteredFranchises = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = FRANCHISES.filter((f) => {
      const matchesCat =
        selectedCategory === "All" || f.categories.includes(selectedCategory);
      const matchesSize = sizeFilter === "all" || f.size === sizeFilter;
      const matchesQuery = !q || f.name.toLowerCase().includes(q);
      return matchesCat && matchesSize && matchesQuery;
    });

    if (sortBy === "az") {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === "za") {
      return [...filtered].sort((a, b) => b.name.localeCompare(a.name));
    }
    return filtered;
  }, [search, selectedCategory, sizeFilter, sortBy]);

  const visibleFranchises = useMemo(
    () => filteredFranchises.slice(0, visibleLimit),
    [filteredFranchises, visibleLimit]
  );

  const hasMore = visibleLimit < filteredFranchises.length;

  const metaQueries = useQueries({
    queries: visibleFranchises.map((f) => ({
      queryKey: franchiseMetaQueryKey(f),
      queryFn: () => fetchFranchiseMeta(f),
      staleTime: 1000 * 60 * 60 * 24,
    })),
  });

  const handleLoadMore = () => {
    setVisibleLimit((prev) => Math.min(prev + BATCH_SIZE, filteredFranchises.length));
  };

  if (isAuthLoading || !user) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen bg-[#050505]">
        <div className="h-8 w-8 rounded-full border-4 border-zinc-800 border-t-white animate-spin" />
      </div>
    );
  }

  const activeSortLabel = SORT_OPTIONS.find((o) => o.value === sortBy)?.label || "Featured";
  const activeSizeLabel = SIZE_OPTIONS.find((o) => o.value === sizeFilter)?.label || "All";
  const isFiltered =
    selectedCategory !== "All" || sizeFilter !== "all" || search.trim() !== "";
  const activeMenuCount =
    (selectedCategory !== "All" ? 1 : 0) +
    (sizeFilter !== "all" ? 1 : 0) +
    (sortBy !== "featured" ? 1 : 0);
  const hasMenuFilters = activeMenuCount > 0;

  return (
    <main className="flex-1 flex flex-col relative min-h-screen bg-[#050505] text-white pb-24 font-sans">
      {/* Sticky Header */}
      <div className="sticky top-0 z-40 bg-[#050505]/90 backdrop-blur-xl pt-4 sm:pt-5 pb-3.5 sm:pb-4 px-4 border-b border-zinc-800/80 shadow-[0_10px_30px_rgba(0,0,0,0.7)]">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#2dd4bf]/25 to-transparent pointer-events-none" />

        <div className="w-full max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Back"
              className="group w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900/90 hover:bg-zinc-850 text-zinc-400 hover:text-white border border-zinc-800/90 hover:border-[#2dd4bf]/50 hover:shadow-[0_0_15px_rgba(45,212,191,0.18)] active:scale-95 transition-all duration-200 cursor-pointer shrink-0"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:-translate-x-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-white truncate">
                Universes &amp; Franchises
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5 font-medium">
                {isFiltered
                  ? `${filteredFranchises.length} of ${FRANCHISES.length} film sagas & universes`
                  : `${FRANCHISES.length} iconic film sagas & universes`}
              </p>
            </div>
          </div>

          {/* Search + Unified Filter/Sort Dropdown + Random Pick */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-52">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search franchises..."
                className="w-full h-9 pl-8 pr-8 rounded-xl bg-zinc-900/80 border border-zinc-800/80 focus:border-[#2dd4bf]/60 text-xs text-white placeholder-zinc-500 focus:outline-none transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Unified Category, Size & Sort Dropdown */}
            <div ref={filterMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setIsFilterMenuOpen((prev) => !prev)}
                aria-expanded={isFilterMenuOpen}
                aria-haspopup="true"
                aria-label="Filter and sort franchises"
                className={`h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  hasMenuFilters
                    ? "bg-[#2dd4bf]/15 border-[#2dd4bf]/45 text-[#2dd4bf]"
                    : "bg-zinc-900/80 border-zinc-800/80 text-zinc-300 hover:text-white hover:border-zinc-700"
                }`}
              >
                <SlidersHorizontal size={13} />
                <span className="max-w-[100px] truncate">
                  {selectedCategory !== "All"
                    ? selectedCategory
                    : sizeFilter !== "all"
                      ? activeSizeLabel
                      : activeSortLabel}
                </span>
                {activeMenuCount > 1 && (
                  <span className="px-1.5 py-0.5 rounded bg-[#2dd4bf]/20 text-[10px] leading-none font-bold">
                    {activeMenuCount}
                  </span>
                )}
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-150 ${isFilterMenuOpen ? "rotate-180" : ""}`}
                />
              </button>

              {isFilterMenuOpen && (
                <div className="absolute -right-16 sm:right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm shadow-[0_12px_40px_rgba(0,0,0,0.9)] p-2 z-50">
                    {/* Categories */}
                    <div className="px-1 pb-2 mb-2 border-b border-zinc-800/80">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-1 mb-1.5">
                        Category
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        {FRANCHISE_CATEGORIES.map((category) => {
                          const isActive = selectedCategory === category;
                          return (
                            <button
                              key={category}
                              type="button"
                              onClick={() => handleCategoryChange(category)}
                              className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                isActive
                                  ? "bg-[#2dd4bf]/15 text-[#2dd4bf] border border-[#2dd4bf]/40"
                                  : "text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent"
                              }`}
                            >
                              {category}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Saga Size */}
                    <div className="px-1 pb-2 mb-2 border-b border-zinc-800/80">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-1 mb-1.5">
                        Saga Size
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        {SIZE_OPTIONS.map((option) => {
                          const isActive = sizeFilter === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => handleSizeChange(option.value)}
                              className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                isActive
                                  ? "bg-[#2dd4bf]/15 text-[#2dd4bf] border border-[#2dd4bf]/40"
                                  : "text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent"
                              }`}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Sort Order */}
                    <div className="px-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-1 mb-1">
                        Sort Order
                      </p>
                      <div className="space-y-0.5">
                        {SORT_OPTIONS.map((option) => {
                          const isActive = option.value === sortBy;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => handleSortChange(option.value)}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                                isActive
                                  ? "bg-[#2dd4bf]/15 text-[#2dd4bf] font-bold"
                                  : "text-zinc-300 hover:bg-zinc-900 hover:text-white font-medium"
                              }`}
                            >
                              <span>{option.label}</span>
                              {isActive && <Check size={12} />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {hasMenuFilters && (
                      <div className="mt-2 pt-2 border-t border-zinc-800/80 px-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory("All");
                            setSizeFilter("all");
                            setSortBy("featured");
                            setVisibleLimit(BATCH_SIZE);
                            setIsFilterMenuOpen(false);
                          }}
                          className="w-full py-1.5 rounded-lg text-[11px] font-semibold text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer"
                        >
                          Reset Filter &amp; Sort
                        </button>
                      </div>
                    )}
                  </div>
              )}
            </div>

            <RandomFranchisePickButton franchises={filteredFranchises} />
          </div>
        </div>
      </div>

      {/* 2:3 Vertical Stacked Collection Poster Grid */}
      <div className="w-full max-w-5xl mx-auto px-4 mt-6">
        {filteredFranchises.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <h3 className="text-lg font-semibold text-white mb-1">No matching franchises</h3>
            <p className="text-sm text-zinc-500 mb-4">
              Try searching for another universe or clearing your category filter.
            </p>
            {isFiltered && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedCategory("All");
                  setSizeFilter("all");
                  setVisibleLimit(BATCH_SIZE);
                }}
                className="px-4 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-white cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <InfiniteScroll
            hasMore={hasMore}
            isLoading={false}
            onLoadMore={handleLoadMore}
          >
            <div className="grid grid-cols-3 md:grid-cols-6 gap-x-3 gap-y-5 sm:gap-x-4 sm:gap-y-6 lg:gap-x-6 lg:gap-y-7">
              {visibleFranchises.map((franchise, idx) => {
                const meta = metaQueries[idx]?.data;

                return (
                  <motion.button
                    key={franchise.name}
                    type="button"
                    initial={{ opacity: 0, y: 16, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: 0.32,
                      delay: Math.min((idx % 12) * 0.03, 0.32),
                      ease: [0.21, 0.47, 0.32, 0.98],
                    }}
                    onClick={() =>
                      router.push(
                        `/discover/franchise/${franchise.type}/${franchise.id}/${encodeURIComponent(
                          franchise.name
                        )}`
                      )
                    }
                    className="group cursor-pointer flex flex-col gap-2 text-left pt-2"
                  >
                    {/* Stacked Collection Depth + 2:3 Poster Frame */}
                    <div className="relative w-full">
                      {/* Back stack layers */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-2 inset-x-3 h-3 rounded-t-lg bg-zinc-800/45 border-t border-x border-white/10 transition-transform duration-300 group-hover:-translate-y-1"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-1 inset-x-1.5 h-3 rounded-t-lg bg-zinc-800/75 border-t border-x border-white/15 transition-transform duration-300 group-hover:-translate-y-0.5"
                      />

                      <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800/70 shadow-lg group-hover:scale-[1.03] group-hover:border-white/30 group-hover:shadow-2xl transition-all duration-300">
                        {meta?.poster ? (
                          <img
                            src={meta.poster}
                            alt={franchise.name}
                            className="w-full h-full object-cover animate-in fade-in duration-300"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-zinc-800/60 to-zinc-950 animate-pulse" />
                        )}

                        {meta?.yearSpan && (
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/90 via-black/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-250 flex items-center gap-1">
                            <Calendar size={10} className="text-[#2dd4bf] shrink-0" />
                            <span className="text-[10px] font-bold text-zinc-100 tabular-nums">
                              {meta.yearSpan}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Name & Movie Count Below */}
                    <div className="min-w-0 w-full">
                      <h3 className="text-xs sm:text-sm font-bold text-zinc-200 truncate group-hover:text-white transition-colors">
                        {franchise.name}
                      </h3>
                      <span className="text-[10px] sm:text-[11px] text-zinc-500 font-medium block mt-0.5">
                        {meta?.countLabel || "Collection"}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </InfiniteScroll>
        )}
      </div>
    </main>
  );
}
