"use client";

import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useInfiniteQuery } from "@tanstack/react-query";
import { DragEndEvent, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { AppDispatch, RootState } from "@/store";
import {
  addMovieToList,
  createNewList,
  fetchLists,
  removeMovieFromList,
  reorderListItems,
} from "@/features/lists/store/listSlice";
import { FEATURED_LISTS } from "@/features/lists/data/curatedLists";
import { api } from "@/lib/api";
import {
  MediaFilter,
  SortOption,
  VALID_SORTS,
  ViewMode,
  getReleaseTimestamp,
} from "../utils/listDetailOptions";

const userItemsDetailsCache = new Map<string, any>();

/**
 * Manages state and queries for both personal custom lists and curated featured lists:
 * batch TMDB hydration, curated infinite pagination, sorting/filtering, URL query sync,
 * cloning curated lists, bulk delete, and dnd-kit reordering.
 */
export function useListDetailPage(id: string) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const dispatch = useDispatch<AppDispatch>();

  const isCurated = Boolean(id?.startsWith("curated-"));
  const curatedDef = useMemo(() => FEATURED_LISTS.find((f) => f.id === id), [id]);

  const { lists, isLoading } = useSelector((state: RootState) => state.lists);

  const isAlreadyCloned = useMemo(() => {
    if (!isCurated || !curatedDef || !lists) return false;
    return lists.some(
      (l) =>
        l.name.trim() === curatedDef.name.trim() &&
        l.description?.includes("[tvtrac curated copy]")
    );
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

  const [itemsDetails, setItemsDetails] = useState<Record<string, any>>(() =>
    Object.fromEntries(userItemsDetailsCache)
  );

  const initialSortParam = searchParams?.get("sort") || "default";
  const initialTypeParam = searchParams?.get("type") || "all";
  const initialViewParam: ViewMode = searchParams?.get("view") === "list" ? "list" : "grid";
  const initialLimit = searchParams ? parseInt(searchParams.get("limit") || "24", 10) : 24;

  const [sortBy, setSortBy] = useState<SortOption>(
    VALID_SORTS.has(initialSortParam) ? (initialSortParam as SortOption) : "default"
  );
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>(
    initialTypeParam === "movie" || initialTypeParam === "tv" ? initialTypeParam : "all"
  );
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewParam);
  const [isEditing, setIsEditing] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [localItems, setLocalItems] = useState<any[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [isCloning, setIsCloning] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [userVisibleLimit, setUserVisibleLimit] = useState<number>(
    !isNaN(initialLimit) && initialLimit >= 24 ? initialLimit : 24
  );
  const [isLoadingUserBatch, setIsLoadingUserBatch] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const {
    data: curatedData,
    fetchNextPage: loadMoreCurated,
    hasNextPage: hasMoreCurated,
    isFetchingNextPage: isLoadingMore,
    isLoading: isCuratedLoading,
  } = useInfiniteQuery({
    queryKey: ["curated-list", id],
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
          rank: (pageParam - 1) * 20 + index + 1,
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
    enabled: isCurated && Boolean(curatedDef),
    staleTime: 1000 * 60 * 60 * 24,
  });

  const curatedItems = useMemo(() => {
    if (!curatedData) return [];
    return curatedData.pages.flatMap((p) => p.items).slice(0, curatedDef?.totalCount || 0);
  }, [curatedData, curatedDef?.totalCount]);

  useEffect(() => {
    if (curatedData) {
      const allDetails = curatedData.pages.reduce(
        (acc, page) => ({ ...acc, ...page.detailsMap }),
        {}
      );
      setItemsDetails((prev) => ({ ...prev, ...allDetails }));
    }
  }, [curatedData]);

  useEffect(() => {
    if (!isCurated && lists.length === 0) {
      dispatch(fetchLists());
    }
  }, [dispatch, lists.length, isCurated]);

  const list = isCurated ? null : lists.find((l) => l.id === id);
  const activeItems = isCurated ? curatedItems : list?.items || [];
  const isClonedCopy = Boolean(list?.description?.includes("[tvtrac curated copy]"));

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
          const titleA = (
            itemsDetails[`${a.mediaType}-${a.tmdbId}`]?.title ||
            itemsDetails[`${a.mediaType}-${a.tmdbId}`]?.name ||
            ""
          ).toLowerCase();
          const titleB = (
            itemsDetails[`${b.mediaType}-${b.tmdbId}`]?.title ||
            itemsDetails[`${b.mediaType}-${b.tmdbId}`]?.name ||
            ""
          ).toLowerCase();
          return sortBy === "az" ? titleA.localeCompare(titleB) : titleB.localeCompare(titleA);
        });
      case "default":
      default:
        return items;
    }
  }, [activeItems, mediaFilter, sortBy, itemsDetails, searchQuery]);

  // Sync limit, sort, mediaFilter, and viewMode to URL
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
    const targetItems = isReordering
      ? list.items
      : filteredAndSortedItems.slice(0, userVisibleLimit + 48);
    return targetItems.filter((item) => !itemsDetails[`${item.mediaType}-${item.tmdbId}`]);
  }, [isCurated, list?.items, filteredAndSortedItems, userVisibleLimit, isReordering, itemsDetails]);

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

  const handleCloneList = async () => {
    if (!curatedDef || curatedItems.length === 0 || isCloning) return;
    setIsCloning(true);
    try {
      const newList = await dispatch(
        createNewList({
          name: curatedDef.name,
          description: "[tvtrac curated copy]",
        })
      ).unwrap();

      for (const item of curatedItems) {
        await dispatch(
          addMovieToList({
            listId: newList.id,
            data: { tmdbId: item.tmdbId, mediaType: item.mediaType },
          })
        );
      }

      setToastMessage("Saved to My Lists");
      setTimeout(() => setToastMessage(null), 3000);
    } catch {
      alert("Failed to save list to account.");
    } finally {
      setIsCloning(false);
    }
  };

  const handleToggleSelect = (key: string) => {
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleBulkDelete = () => {
    selectedItems.forEach((key) => {
      const [mediaType, tmdbId] = key.split("-");
      dispatch(
        removeMovieFromList({
          listId: id,
          data: { tmdbId: String(tmdbId), mediaType: mediaType as "movie" | "tv" },
        })
      );
    });
    setSelectedItems(new Set());
    setIsEditing(false);
  };

  const handleStartReorder = () => {
    if (!list?.items) return;
    setSortBy("default");
    setIsReordering(true);
    setLocalItems(list.items);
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
        const oldIndex = items.findIndex(
          (item) => `${item.mediaType}-${item.tmdbId}` === active.id
        );
        const newIndex = items.findIndex(
          (item) => `${item.mediaType}-${item.tmdbId}` === over.id
        );
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleSaveOrder = async () => {
    try {
      await dispatch(reorderListItems({ listId: id, items: localItems })).unwrap();
      setIsReordering(false);
    } catch {
      alert("Failed to save order");
    }
  };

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

  const displayTitle = isCurated ? curatedDef?.name : list?.name;
  const rawDesc = isCurated ? curatedDef?.description : list?.description;
  const displayDescription = rawDesc?.replace("[tvtrac curated copy]", "")?.trim();

  return {
    isCurated,
    curatedDef,
    list,
    lists,
    isLoading,
    isCuratedLoading,
    isAlreadyCloned,
    isClonedCopy,
    displayTitle,
    displayDescription,
    heroBackdrop,
    itemsDetails,
    filteredAndSortedItems,
    userVisibleLimit,
    isLoadingUserBatch,
    handleLoadMoreUserList,
    hasMoreCurated: Boolean(hasMoreCurated),
    isLoadingMore,
    loadMoreCurated,
    sortBy,
    setSortBy,
    mediaFilter,
    setMediaFilter,
    viewMode,
    setViewMode,
    searchQuery,
    setSearchQuery,
    isScrolled,
    isSearchModalOpen,
    setIsSearchModalOpen,
    isEditModalOpen,
    setIsEditModalOpen,
    isEditing,
    setIsEditing,
    isReordering,
    setIsReordering,
    localItems,
    selectedItems,
    setSelectedItems,
    isCloning,
    toastMessage,
    sensors,
    handleCloneList,
    handleToggleSelect,
    handleBulkDelete,
    handleStartReorder,
    handleDragEnd,
    handleSaveOrder,
  };
}
