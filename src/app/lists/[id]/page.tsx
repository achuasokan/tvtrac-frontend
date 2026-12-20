"use client";

import { useEffect, useState, useMemo } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useParams, useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import { RootState, AppDispatch } from "@/store";
import { fetchLists, removeMovieFromList, reorderListItems, createNewList, addMovieToList } from "@/features/lists/store/listSlice";
import { SearchAndAddModal } from "@/features/lists/components/SearchAndAddModal";
import { CreateListModal } from "@/features/lists/components/CreateListModal";
import { FEATURED_LISTS, CuratedListDef } from "@/features/lists/data/curatedLists";
import { api } from "@/lib/api";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { SortableListItemCard } from "@/features/lists/components/ListItemCard";
import { Toast } from "@/components/ui/Toast";
import { InfiniteScroll } from "@/components/ui/InfiniteScroll";
import { motion } from "framer-motion";

function CuratedListItem({ item, idx, detail, viewMode = "grid" }: { item: any; idx: number; detail: any; viewMode?: "grid" | "list" }) {
  const [isImgLoaded, setIsImgLoaded] = useState(false);
  const title = detail?.title || detail?.name || "Title";
  const poster = detail?.poster_path ? `https://image.tmdb.org/t/p/w342${detail.poster_path}` : null;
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
            <div className="w-full h-full flex items-center justify-center text-zinc-600 text-[10px]">—</div>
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
            <p className="text-[11px] sm:text-xs text-zinc-400 truncate mt-1.5">
              {detail.overview}
            </p>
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
        ease: [0.21, 0.47, 0.32, 0.98]
      }}
    >
      <Link
        href={`/title/${item.mediaType}/${item.tmdbId}`}
        className="group relative isolate flex flex-col bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800/80 hover:border-white/35 hover:-translate-y-2 hover:scale-[1.03] hover:shadow-[0_14px_28px_rgba(0,0,0,0.85)] transition-all duration-300 h-full"
      >

        <div className="aspect-[2/3] w-full relative bg-zinc-800 overflow-hidden">
          {/* Rank Badge on Poster */}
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
              className={`w-full h-full object-cover group-hover:scale-105 transition-all duration-500 ${isImgLoaded ? "opacity-100 scale-100" : "opacity-0 scale-95"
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

const userItemsDetailsCache = new Map<string, any>();

const SORT_OPTIONS = [
  { value: "default", label: "Default Order" },
  { value: "last_added", label: "Latest Added" },
  { value: "first_added", label: "First Added" },
  { value: "rating_desc", label: "Highest Rating" },
  { value: "rating_asc", label: "Lowest Rating" },
  { value: "release_desc", label: "Newest Release" },
  { value: "release_asc", label: "Oldest Release" },
  { value: "az", label: "Alphabetical (A-Z)", shortLabel: "A-Z" },
  { value: "za", label: "Alphabetical (Z-A)", shortLabel: "Z-A" },
] as const;

type SortOption = (typeof SORT_OPTIONS)[number]["value"];
type MediaFilter = "all" | "movie" | "tv";

const VALID_SORTS = new Set<string>(SORT_OPTIONS.map((o) => o.value));

function getReleaseTimestamp(detail: any): number | null {
  const rawDate = detail?.release_date || detail?.first_air_date;
  if (!rawDate) return null;
  const ts = new Date(rawDate).getTime();
  return Number.isNaN(ts) ? null : ts;
}

export default function ListDetailsPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const dispatch = useDispatch<AppDispatch>();

  const isCurated = id?.startsWith("curated-");
  const curatedDef = useMemo(() => FEATURED_LISTS.find(f => f.id === id), [id]);

  const { lists, isLoading } = useSelector((state: RootState) => state.lists);

  const isAlreadyCloned = useMemo(() => {
    if (!isCurated || !curatedDef || !lists) return false;
    return lists.some(l => l.name.trim() === curatedDef.name.trim() && l.description?.includes("[tvtrac curated copy]"));
  }, [isCurated, curatedDef, lists]);
  const isSearchModalOpen = !isCurated && searchParams?.get("add") === "1";
  const setIsSearchModalOpen = (open: boolean) => {
    const params = new URLSearchParams(searchParams?.toString() || "");
    if (open) {
      params.set("add", "1");
    } else {
      params.delete("add");
      params.delete("q");
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const [itemsDetails, setItemsDetails] = useState<Record<string, any>>(() => {
    return Object.fromEntries(userItemsDetailsCache);
  });
  const initialSortParam = searchParams?.get("sort") || "default";
  const initialTypeParam = searchParams?.get("type") || "all";
  const initialViewParam = searchParams?.get("view") === "list" ? "list" : "grid";

  const [sortBy, setSortBy] = useState<SortOption>(
    VALID_SORTS.has(initialSortParam) ? (initialSortParam as SortOption) : "default"
  );
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>(
    initialTypeParam === "movie" || initialTypeParam === "tv" ? initialTypeParam : "all"
  );
  const [viewMode, setViewMode] = useState<"grid" | "list">(initialViewParam);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [localItems, setLocalItems] = useState<any[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  // Curated List Specific State
  const [searchQuery, setSearchQuery] = useState("");
  const [isCloning, setIsCloning] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const {
    data: curatedData,
    fetchNextPage: loadMoreCurated,
    hasNextPage: hasMoreCurated,
    isFetchingNextPage: isLoadingMore,
    isLoading: isCuratedLoading
  } = useInfiniteQuery({
    queryKey: ['curated-list', id],
    queryFn: async ({ pageParam = 1 }) => {
      if (!curatedDef) throw new Error("Not a curated list");

      const queryParams = new URLSearchParams({
        type: curatedDef.fetchParams.type,
        page: String(pageParam),
        ...curatedDef.fetchParams.params,
      }).toString();

      const res = await api.get(`/tmdb/discover/advanced?${queryParams}`);
      const items = res.data?.results || [];

      const detailsMap: Record<string, any> = {};
      const formattedItems = items.map((item: any, index: number) => {
        const key = `${curatedDef.fetchParams.type}-${item.id}`;
        detailsMap[key] = item;
        return {
          tmdbId: String(item.id),
          mediaType: curatedDef.fetchParams.type,
          addedAt: new Date().toISOString(),
          rank: (pageParam - 1) * 20 + index + 1
        };
      });

      return {
        items: formattedItems,
        detailsMap,
        nextPage: items.length > 0 ? pageParam + 1 : undefined,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const currentCount = allPages.reduce((acc, page) => acc + page.items.length, 0);
      if (curatedDef && currentCount >= curatedDef.totalCount) return undefined;
      return lastPage.nextPage;
    },
    enabled: isCurated && !!curatedDef,
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
  });

  const curatedItems = useMemo(() => {
    if (!curatedData) return [];
    return curatedData.pages.flatMap(p => p.items).slice(0, curatedDef?.totalCount || 0);
  }, [curatedData, curatedDef?.totalCount]);

  useEffect(() => {
    if (curatedData) {
      const allDetails = curatedData.pages.reduce((acc, page) => ({ ...acc, ...page.detailsMap }), {});
      setItemsDetails(prev => ({ ...prev, ...allDetails }));
    }
  }, [curatedData]);

  // Clone curated list to personal account
  const handleCloneList = async () => {
    if (!curatedDef || curatedItems.length === 0 || isCloning) return;
    setIsCloning(true);
    try {
      const newList = await dispatch(createNewList({
        name: curatedDef.name,
        description: "[tvtrac curated copy]",
      })).unwrap();

      // Add items sequentially
      for (const item of curatedItems) {
        await dispatch(addMovieToList({
          listId: newList.id,
          data: { tmdbId: item.tmdbId, mediaType: item.mediaType }
        }));
      }

      setToastMessage("Saved to My Lists");
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err) {
      alert("Failed to save list to account.");
    } finally {
      setIsCloning(false);
    }
  };

  const handleToggleSelect = (key: string) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleBulkDelete = () => {
    selectedItems.forEach(key => {
      const [mediaType, tmdbId] = key.split('-');
      dispatch(removeMovieFromList({ listId: id, data: { tmdbId: String(tmdbId), mediaType: mediaType as 'movie' | 'tv' } }));
    });
    setSelectedItems(new Set());
    setIsEditing(false);
  };

  const handleStartReorder = () => {
    if (!list?.items) return;
    setSortBy("default");
    setIsReordering(true);
    setLocalItems(list.items);
    setIsMenuOpen(false);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setLocalItems((items) => {
        const oldIndex = items.findIndex((item) => `${item.mediaType}-${item.tmdbId}` === active.id);
        const newIndex = items.findIndex((item) => `${item.mediaType}-${item.tmdbId}` === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleSaveOrder = async () => {
    try {
      await dispatch(reorderListItems({ listId: id, items: localItems })).unwrap();
      setIsReordering(false);
    } catch (err) {
      alert("Failed to save order");
    }
  };

  useEffect(() => {
    if (!isCurated && lists.length === 0) {
      dispatch(fetchLists());
    }
  }, [dispatch, lists.length, isCurated]);

  const list = isCurated ? null : lists.find(l => l.id === id);
  const activeItems = isCurated ? curatedItems : (list?.items || []);
  const isClonedCopy = list?.description?.includes("[tvtrac curated copy]");

  // Filter & Sort Items
  const filteredAndSortedItems = useMemo(() => {
    let items = [...activeItems];

    if (mediaFilter !== "all") {
      items = items.filter((item) => item.mediaType === mediaFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter((item) => {
        const details = itemsDetails[`${item.mediaType}-${item.tmdbId}`];
        const title = (details?.title || details?.name || "").toLowerCase();
        return title.includes(q);
      });
    }

    switch (sortBy) {
      case "first_added":
        return items.sort(
          (a, b) => new Date(a.addedAt || 0).getTime() - new Date(b.addedAt || 0).getTime()
        );
      case "last_added":
        return items.sort(
          (a, b) => new Date(b.addedAt || 0).getTime() - new Date(a.addedAt || 0).getTime()
        );
      case "rating_desc":
        return items.sort((a, b) => {
          const ratingA = itemsDetails[`${a.mediaType}-${a.tmdbId}`]?.vote_average || 0;
          const ratingB = itemsDetails[`${b.mediaType}-${b.tmdbId}`]?.vote_average || 0;
          return ratingB - ratingA;
        });
      case "rating_asc":
        return items.sort((a, b) => {
          const ratingA = itemsDetails[`${a.mediaType}-${a.tmdbId}`]?.vote_average || 0;
          const ratingB = itemsDetails[`${b.mediaType}-${b.tmdbId}`]?.vote_average || 0;
          return ratingA - ratingB;
        });
      case "release_desc":
      case "release_asc":
        return items.sort((a, b) => {
          const tsA = getReleaseTimestamp(itemsDetails[`${a.mediaType}-${a.tmdbId}`]);
          const tsB = getReleaseTimestamp(itemsDetails[`${b.mediaType}-${b.tmdbId}`]);
          if (tsA === null && tsB === null) return 0;
          if (tsA === null) return 1;
          if (tsB === null) return -1;
          return sortBy === "release_desc" ? tsB - tsA : tsA - tsB;
        });
      case "az":
      case "za":
        return items.sort((a, b) => {
          const titleA = (itemsDetails[`${a.mediaType}-${a.tmdbId}`]?.title || itemsDetails[`${a.mediaType}-${a.tmdbId}`]?.name || "").toLowerCase();
          const titleB = (itemsDetails[`${b.mediaType}-${b.tmdbId}`]?.title || itemsDetails[`${b.mediaType}-${b.tmdbId}`]?.name || "").toLowerCase();
          if (sortBy === "az") return titleA.localeCompare(titleB);
          return titleB.localeCompare(titleA);
        });
      case "default":
      default:
        return items;
    }
  }, [activeItems, mediaFilter, sortBy, itemsDetails, searchQuery]);

  // User List Specific Batch Pagination State
  const initialLimit = searchParams ? parseInt(searchParams.get("limit") || "24", 10) : 24;
  const [userVisibleLimit, setUserVisibleLimit] = useState<number>(!isNaN(initialLimit) && initialLimit >= 24 ? initialLimit : 24);
  const [isLoadingUserBatch, setIsLoadingUserBatch] = useState(false);

  // Sync limit, sort, and media type filter to URL
  useEffect(() => {
    if (typeof window === "undefined") return;

    const currentParams = new URLSearchParams(searchParams?.toString() || "");
    const nextParams = new URLSearchParams(searchParams?.toString() || "");

    if (!isCurated) {
      if (userVisibleLimit > 24) {
        nextParams.set("limit", String(userVisibleLimit));
      } else {
        nextParams.delete("limit");
      }
    }

    if (sortBy !== "default") {
      nextParams.set("sort", sortBy);
    } else {
      nextParams.delete("sort");
    }

    if (mediaFilter !== "all") {
      nextParams.set("type", mediaFilter);
    } else {
      nextParams.delete("type");
    }

    if (viewMode !== "grid") {
      nextParams.set("view", viewMode);
    } else {
      nextParams.delete("view");
    }

    if (nextParams.toString() !== currentParams.toString()) {
      const qs = nextParams.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [userVisibleLimit, sortBy, mediaFilter, viewMode, isCurated, searchParams, pathname, router]);

  const missingItems = useMemo(() => {
    if (isCurated || !list?.items || list.items.length === 0) return [];
    // Pre-fetch 48 items ahead in the active sort/filter order so posters load immediately
    const targetItems = isReordering
      ? list.items
      : filteredAndSortedItems.slice(0, userVisibleLimit + 48);
    return targetItems.filter((item) => {
      const key = `${item.mediaType}-${item.tmdbId}`;
      return !itemsDetails[key];
    });
  }, [isCurated, list?.items, filteredAndSortedItems, userVisibleLimit, isReordering, itemsDetails]);

  // Batch fetch title details for user custom lists
  useEffect(() => {
    if (!isCurated && list?.items && list.items.length > 0 && missingItems.length > 0) {
      const fetchMissingBatch = async () => {
        try {
          const res = await api.post("/tmdb/batch", { items: missingItems });
          if (res.data) {
            Object.entries(res.data).forEach(([k, v]) => userItemsDetailsCache.set(k, v));
            setItemsDetails((prev) => ({ ...prev, ...res.data }));
          }
        } catch (err) {
          console.error("Batch fetch error:", err);
        }
      };
      fetchMissingBatch();
    }
  }, [missingItems, isCurated, list?.items]);

  const handleLoadMoreUserList = () => {
    if (isLoadingUserBatch || userVisibleLimit >= filteredAndSortedItems.length) return;
    setIsLoadingUserBatch(true);
    setUserVisibleLimit((prev) => Math.min(prev + 24, filteredAndSortedItems.length));
    setIsLoadingUserBatch(false);
  };



  if (isCurated && !curatedDef) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white p-4">
        <h1 className="text-2xl font-bold mb-4">Featured list not found</h1>
        <button
          onClick={() => router.push('/lists')}
          className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  if (!isCurated && !list) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white p-4">
        <h1 className="text-2xl font-bold mb-4">List not found</h1>
        <button
          onClick={() => router.push('/lists')}
          className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  const renderOptionsMenu = () => (
    <>
      <div className="fixed inset-0 z-40" onClick={() => setIsMenuOpen(false)}></div>
      <div className="absolute right-0 top-full mt-2 w-max min-w-[160px] bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm shadow-[0_12px_40px_rgba(0,0,0,0.9)] py-1 z-50 animate-in fade-in zoom-in-95 duration-100 overflow-hidden">
        <button
          onClick={() => { setIsEditModalOpen(true); setIsMenuOpen(false); }}
          className="w-full flex items-center gap-3 px-3 py-1.5 text-xs text-left text-zinc-300 hover:bg-zinc-900 hover:text-white transition-colors cursor-pointer font-medium whitespace-nowrap"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 opacity-70 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
          Edit Details
        </button>
        <button
          onClick={handleStartReorder}
          className="w-full flex items-center gap-3 px-3 py-1.5 text-xs text-left text-zinc-300 hover:bg-zinc-900 hover:text-white transition-colors cursor-pointer font-medium whitespace-nowrap"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 opacity-70 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
          </svg>
          Reorder Items
        </button>
        <button
          onClick={() => { setIsEditing(true); setIsMenuOpen(false); }}
          className="w-full sm:hidden flex items-center gap-3 px-3 py-1.5 text-xs text-left text-red-400 hover:bg-red-950/30 hover:text-red-300 transition-colors cursor-pointer font-medium mt-1 whitespace-nowrap"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 opacity-70 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Remove Items
        </button>
      </div>
    </>
  );

  const displayTitle = isCurated ? curatedDef?.name : list?.name;
  const rawDesc = isCurated ? curatedDef?.description : list?.description;
  const displayDescription = rawDesc?.replace("[tvtrac curated copy]", "")?.trim();

  const heroBackdrop = useMemo(() => {
    for (const item of activeItems.slice(0, 6)) {
      const detail = itemsDetails[`${item.mediaType}-${item.tmdbId}`];
      if (detail?.backdrop_path) {
        return `https://image.tmdb.org/t/p/w1280${detail.backdrop_path}`;
      }
      if (detail?.poster_path) {
        return `https://image.tmdb.org/t/p/w780${detail.poster_path}`;
      }
    }
    return null;
  }, [activeItems, itemsDetails]);

  return (
    <div className="min-h-screen bg-black pb-24 relative overflow-x-hidden">
      {/* Ambient Backdrop Glow */}
      {heroBackdrop && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 sm:h-80 md:h-96 overflow-hidden z-0">
          <img
            src={heroBackdrop}
            alt=""
            className="w-full h-full object-cover opacity-65 blur-2xl scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/45 to-black" />
        </div>
      )}
      {/* Compact Sticky Header */}
      <div className={`fixed top-0 left-0 right-0 z-50 bg-[#050505]/95 backdrop-blur-md border-b border-white/10 shadow-lg transition-all duration-300 flex items-center justify-between h-16 px-4 max-w-7xl mx-auto ${isScrolled ? 'opacity-100 pointer-events-auto translate-y-0' : 'opacity-0 pointer-events-none -translate-y-4'}`}>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push('/lists')}
            aria-label="Back to Lists"
            className="group flex items-center justify-center w-9 h-9 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900/90 hover:bg-zinc-850 text-zinc-400 hover:text-white border border-zinc-800/90 hover:border-[#2dd4bf]/50 hover:shadow-[0_0_15px_rgba(45,212,191,0.18)] active:scale-95 transition-all duration-200 cursor-pointer shrink-0 outline-none focus:outline-none focus:ring-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <h1 className="text-lg font-bold text-white truncate max-w-[200px] sm:max-w-xs">{displayTitle}</h1>
        </div>

        {isCurated ? (
          !isAlreadyCloned && (
            <button
              onClick={handleCloneList}
              disabled={isCloning}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white text-black font-bold rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm text-xs hover:bg-zinc-200 transition-all shadow-lg disabled:opacity-50 cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              {isCloning ? "Saving..." : "Save to My Lists"}
            </button>
          )
        ) : (
          <div className="flex items-center gap-2">
            {isReordering ? (
              <>
                <button
                  onClick={() => setIsReordering(false)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-bold text-xs tracking-wider uppercase bg-zinc-900/90 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-zinc-700/80 hover:border-zinc-500 shadow-lg active:scale-95 transition-all cursor-pointer backdrop-blur-md"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  <span>Cancel</span>
                </button>
                <button
                  onClick={handleSaveOrder}
                  className="group flex items-center gap-1.5 px-4 sm:px-5 py-1.5 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-black text-xs sm:text-sm tracking-wide bg-gradient-to-r from-[#d98a59] via-[#fed7b8] to-[#d98a59] text-black shadow-[0_0_20px_rgba(217,138,89,0.4)] hover:shadow-[0_0_28px_rgba(217,138,89,0.65)] hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer border border-white/25"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 stroke-[2.5] text-black group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Save Order</span>
                </button>
              </>
            ) : isEditing ? (
              <>
                <button
                  onClick={() => { setIsEditing(false); setSelectedItems(new Set()); }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-bold text-xs tracking-wider uppercase bg-zinc-900/90 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-zinc-700/80 hover:border-zinc-500 shadow-lg active:scale-95 transition-all cursor-pointer backdrop-blur-md"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  <span>Cancel</span>
                </button>
                {selectedItems.size > 0 && (
                  <button
                    onClick={handleBulkDelete}
                    className="flex items-center gap-1.5 px-4 sm:px-5 py-1.5 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-black text-xs sm:text-sm tracking-wide bg-gradient-to-r from-red-600 via-rose-500 to-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_28px_rgba(239,68,68,0.6)] hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer border border-red-400/30"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    <span>Delete ({selectedItems.size})</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  onClick={() => setIsSearchModalOpen(true)}
                  className="p-2 bg-white text-black rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm hover:bg-zinc-200 transition-all shadow-lg cursor-pointer"
                  title="Add Movie / Show"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                </button>
                <div className="relative">
                  <button
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="flex items-center justify-center w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 text-white shadow-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                    title="List Options"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM16 12a2 2 0 100-4 2 2 0 000 4z" />
                    </svg>
                  </button>
                  {isMenuOpen && renderOptionsMenu()}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Main Expanded Header */}
      <div className="relative z-30 pt-4 pb-0 px-4 max-w-7xl mx-auto">
        {/* Compact Single-Row Title & Header Actions */}
        <div className="flex items-center justify-between gap-2.5 sm:gap-3.5 mb-2">
          <button
            type="button"
            onClick={() => router.push('/lists')}
            aria-label="Back to Lists"
            className="group flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900/90 hover:bg-zinc-850 text-zinc-400 hover:text-white border border-zinc-800/90 hover:border-[#2dd4bf]/50 hover:shadow-[0_0_15px_rgba(45,212,191,0.18)] active:scale-95 transition-all duration-200 cursor-pointer shrink-0 outline-none focus:outline-none focus:ring-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:-translate-x-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>

          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight min-w-0 flex-1 truncate">{displayTitle}</h1>

          {!isCurated && (
            <div className="flex items-center gap-2 shrink-0 ml-auto">
              {isReordering ? (
                <>
                  <button
                    onClick={() => setIsReordering(false)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-bold text-xs tracking-wider uppercase bg-zinc-900/90 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-zinc-700/80 hover:border-zinc-500 shadow-lg active:scale-95 transition-all cursor-pointer backdrop-blur-md"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    <span>Cancel</span>
                  </button>
                  <button
                    onClick={handleSaveOrder}
                    className="group flex items-center gap-1.5 px-4 sm:px-5 py-1.5 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-black text-xs sm:text-sm tracking-wide bg-gradient-to-r from-[#d98a59] via-[#fed7b8] to-[#d98a59] text-black shadow-[0_0_20px_rgba(217,138,89,0.4)] hover:shadow-[0_0_28px_rgba(217,138,89,0.65)] hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer border border-white/25"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 stroke-[2.5] text-black group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Save Order</span>
                  </button>
                </>
              ) : isEditing ? (
                <>
                  <button
                    onClick={() => { setIsEditing(false); setSelectedItems(new Set()); }}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-bold text-xs tracking-wider uppercase bg-zinc-900/90 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-zinc-700/80 hover:border-zinc-500 shadow-lg active:scale-95 transition-all cursor-pointer backdrop-blur-md"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    <span>Cancel</span>
                  </button>
                  {selectedItems.size > 0 && (
                    <button
                      onClick={handleBulkDelete}
                      className="flex items-center gap-1.5 px-4 sm:px-5 py-1.5 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-black text-xs sm:text-sm tracking-wide bg-gradient-to-r from-red-600 via-rose-500 to-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_28px_rgba(239,68,68,0.6)] hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer border border-red-400/30"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      <span>Delete ({selectedItems.size})</span>
                    </button>
                  )}
                </>
              ) : (
                <div className="relative">
                  <button
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-zinc-900 border border-zinc-800 text-white shadow-lg hover:bg-zinc-800 transition-colors"
                    title="List Options"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM16 12a2 2 0 100-4 2 2 0 000 4z" />
                    </svg>
                  </button>
                  {isMenuOpen && renderOptionsMenu()}
                </div>
              )}
            </div>
          )}
        </div>

        {isCurated ? (
          <div className="text-zinc-400 text-sm font-medium mb-4 tracking-wide">
            tvtrac curated collection
          </div>
        ) : displayDescription ? (
          <p className="text-zinc-400 mb-4 max-w-2xl text-sm sm:text-base">{displayDescription}</p>
        ) : null}

        {/* Toolbar: Search, Filter, Actions & Sort */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mt-4 pt-4 border-t border-white/5">

          <div className="flex items-center gap-2 w-full sm:w-auto flex-1 max-w-md">
            {/* Search within list */}
            <div className="group relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in this list..."
                className="w-full bg-zinc-950/80 border border-zinc-800 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm px-4 py-2 pl-10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#2dd4bf]/70 focus:shadow-[0_0_20px_rgba(45,212,191,0.25)] transition-all"
              />
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-zinc-500 group-focus-within:text-[#2dd4bf] absolute left-3.5 top-3 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-2.5 text-zinc-500 hover:text-white"
                >
                  ✕
                </button>
              )}
            </div>

            {isCurated ? (
              !isAlreadyCloned && (
                <button
                  onClick={handleCloneList}
                  disabled={isCloning}
                  className="flex items-center justify-center gap-2 bg-white text-black px-4 py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-bold text-sm hover:bg-zinc-200 transition-all shadow-lg whitespace-nowrap disabled:opacity-50 cursor-pointer"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <span>{isCloning ? "Saving..." : "Save List"}</span>
                </button>
              )
            ) : (
              <>
                {!isClonedCopy && !isReordering && (
                  <button
                    onClick={() => setIsSearchModalOpen(true)}
                    className="flex items-center justify-center gap-2 bg-white text-black px-4 py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-bold text-sm hover:bg-zinc-200 transition-all shadow-lg active:scale-95 whitespace-nowrap cursor-pointer"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                    </svg>
                    <span>Add Item</span>
                  </button>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="flex items-stretch sm:items-center bg-zinc-900/30 border border-zinc-800 rounded-lg shadow-sm flex-1 sm:flex-none">
              <div className="flex items-center justify-center gap-1.5 px-3 py-2 text-zinc-400 text-[10px] sm:text-[11px] font-bold tracking-widest uppercase border-r border-zinc-800 whitespace-nowrap">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
                {filteredAndSortedItems.length} items
              </div>

              {/* Custom Sort & Filter Dropdown or Reordering Indicator */}
              {isReordering ? (
                <div className="flex items-center gap-1.5 px-3 sm:px-4 py-2 text-amber-400/90 text-xs font-semibold tracking-wide whitespace-nowrap">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 animate-pulse text-[#d98a59]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                  </svg>
                  <span>Drag cards to reorder</span>
                </div>
              ) : (
                <div className="relative flex-1 sm:flex-none flex">
                  <button
                    onClick={() => setIsSortOpen(!isSortOpen)}
                    className="flex items-center justify-between sm:justify-start w-full gap-2 bg-transparent text-zinc-300 text-sm px-3 sm:px-4 py-2 hover:text-white transition-colors outline-none h-full cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 truncate max-w-[160px] sm:max-w-none text-left">
                      {mediaFilter !== "all" && (
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#2dd4bf]">
                          {mediaFilter === "movie" ? "Movies" : "TV"} ·
                        </span>
                      )}
                      <span className="truncate">
                        {(() => {
                          const active = SORT_OPTIONS.find((o) => o.value === sortBy);
                          return (active && "shortLabel" in active ? active.shortLabel : active?.label) || "Default Order";
                        })()}
                      </span>
                    </span>
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 transition-transform flex-shrink-0 ${isSortOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>

                  {isSortOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setIsSortOpen(false)}></div>
                      <div className="absolute right-0 left-0 sm:left-auto top-full mt-2 sm:w-56 bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm shadow-[0_12px_40px_rgba(0,0,0,0.9)] py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 overflow-hidden">
                        {!isCurated && (
                          <div className="px-2 pb-1.5 mb-1 border-b border-zinc-800/80">
                            <div className="grid grid-cols-3 gap-1 bg-zinc-900/70 p-0.5 rounded-lg">
                              {(
                                [
                                  { value: "all", label: "All" },
                                  { value: "movie", label: "Movies" },
                                  { value: "tv", label: "TV" },
                                ] as const
                              ).map((option) => (
                                <button
                                  key={option.value}
                                  type="button"
                                  onClick={() => setMediaFilter(option.value)}
                                  className={`py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${mediaFilter === option.value
                                      ? "bg-[#2dd4bf]/15 text-[#2dd4bf]"
                                      : "text-zinc-400 hover:text-white"
                                    }`}
                                >
                                  {option.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {SORT_OPTIONS.map((option) => (
                          <button
                            key={option.value}
                            onClick={() => { setSortBy(option.value); setIsSortOpen(false); }}
                            className={`block w-full text-left px-3 py-1.5 text-xs transition-colors cursor-pointer truncate ${sortBy === option.value
                                ? "bg-[#2dd4bf]/15 text-[#2dd4bf] font-bold"
                                : "text-zinc-300 hover:bg-zinc-900 hover:text-white font-medium"
                              }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Grid / Compact List View Toggle */}
            <div className="flex items-center bg-zinc-900/40 border border-zinc-800 rounded-lg p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${viewMode === "grid" ? "bg-zinc-800 text-[#2dd4bf]" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                aria-label="Grid View"
                title="Grid View"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${viewMode === "list" ? "bg-zinc-800 text-[#2dd4bf]" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                aria-label="Compact List View"
                title="Compact List View"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* List Content Grid */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 py-5 sm:py-8">
        {isCuratedLoading || (!isCurated && isLoading && lists.length === 0) ? (
          viewMode === "list" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {[...Array(10)].map((_, idx) => (
                <div key={idx} className="h-28 sm:h-32 w-full rounded-2xl bg-zinc-900/80 border border-zinc-800/60 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2.5 sm:gap-4">
              {[...Array(16)].map((_, idx) => (
                <div key={idx} className="aspect-[2/3] w-full rounded-xl bg-zinc-900/80 border border-zinc-800/60 animate-pulse overflow-hidden" />
              ))}
            </div>
          )
        ) : filteredAndSortedItems.length > 0 ? (
          !isCurated ? (
            <InfiniteScroll
              hasMore={!isReordering && userVisibleLimit < filteredAndSortedItems.length}
              isLoading={isLoadingUserBatch}
              onLoadMore={handleLoadMoreUserList}
            >
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={(isReordering ? localItems : filteredAndSortedItems.slice(0, userVisibleLimit)).map(item => `${item.mediaType}-${item.tmdbId}`)}
                  strategy={rectSortingStrategy}
                >
                  <div className={viewMode === "list" ? "grid grid-cols-1 md:grid-cols-2 gap-3.5" : "grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2.5 sm:gap-4"}>
                    {(isReordering ? localItems : filteredAndSortedItems.slice(0, userVisibleLimit)).map((item, idx) => {
                      const key = `${item.mediaType}-${item.tmdbId}`;
                      return (
                        <SortableListItemCard
                          key={key}
                          id={key}
                          item={item}
                          listId={id}
                          details={itemsDetails[key]}
                          isEditing={isEditing}
                          isReordering={isReordering}
                          isSelected={selectedItems.has(key)}
                          onToggleSelect={handleToggleSelect}
                          index={idx}
                          viewMode={viewMode}
                        />
                      );
                    })}
                  </div>
                </SortableContext>
              </DndContext>
            </InfiniteScroll>
          ) : (
            <InfiniteScroll
              hasMore={hasMoreCurated}
              isLoading={isLoadingMore}
              onLoadMore={loadMoreCurated}
            >
              <div className={viewMode === "list" ? "grid grid-cols-1 md:grid-cols-2 gap-3.5" : "grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2.5 sm:gap-4"}>
                {filteredAndSortedItems.map((item, idx) => (
                  <CuratedListItem key={`${item.mediaType}-${item.tmdbId}`} item={item} idx={idx} detail={itemsDetails[`${item.mediaType}-${item.tmdbId}`]} viewMode={viewMode} />
                ))}
              </div>
            </InfiniteScroll>
          )
        ) : (
          <div className="text-center py-20 text-zinc-500">
            {searchQuery ? "No matching items found for your search." : "This list is empty."}
          </div>
        )}
      </div>

      {!isCurated && (
        <>
          <SearchAndAddModal
            isOpen={isSearchModalOpen}
            onClose={() => setIsSearchModalOpen(false)}
            listId={id}
          />

          <CreateListModal
            isOpen={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            editList={list}
          />
        </>
      )}

      <Toast message={toastMessage} />
    </div>
  );
}
