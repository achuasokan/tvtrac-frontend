"use client";

import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { RootState } from "@/store";
import { api } from "@/lib/api";
import { tmdbService } from "@/services/tmdb.service";
import { extractDominantColor } from "@/utils/colorExtractor";
import {
  CollectionMeta,
  FranchiseTimelineItem,
  getTimelineTimestamp,
  getTodayIsoDate,
  isJunkOrShort,
  isMcuValid,
  isStarWarsValid,
  isUpcomingItem,
  itemKey,
} from "../utils/franchiseTimeline";
import { findParentUniverseForCollection } from "../utils/universeMatcher";

export function useFranchiseTimeline(type: string, entityId: string, franchiseName: string) {
  const router = useRouter();
  const { user } = useSelector((state: RootState) => state.auth);
  const queryClient = useQueryClient();
  const today = getTodayIsoDate();

  const [dominantColor, setDominantColor] = useState<string | null>(null);
  const [watchedMap, setWatchedMap] = useState<Record<string, boolean>>({});
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());
  const fetchedStatusRef = useRef<Set<string>>(new Set());

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage: loadingMore,
    isLoading,
    isFetching,
  } = useInfiniteQuery({
    queryKey: ["franchise-timeline-v3", type, entityId, franchiseName],
    queryFn: async ({ pageParam = 1 }) => {
      if (type === "collection") {
        const collectionIds = decodeURIComponent(entityId).split(",");
        const collectionParts: FranchiseTimelineItem[] = [];
        let overview = "";
        let posterPath: string | null = null;
        let backdropPath: string | null = null;
        let collectionTitle: string | undefined;

        await Promise.all(
          collectionIds.map(async (idStr, index) => {
            const id = idStr.trim();
            if (!id) return;
            if (id.startsWith("movie:")) {
              try {
                const movieId = id.replace("movie:", "");
                const details = await tmdbService.getTitleDetails("movie", movieId);
                if (details && details.id && (details.release_date || details.poster_path || details.title)) {
                  collectionParts.push({ ...details, media_type: "movie" as const });
                }
              } catch {}
            } else {
              try {
                const col = await tmdbService.getCollection(id);
                if (col) {
                  if (index === 0 || !posterPath) {
                    if (col.poster_path) posterPath = col.poster_path;
                    if (col.backdrop_path) backdropPath = col.backdrop_path;
                    if (col.overview && !overview) overview = col.overview;
                    if (col.name && !collectionTitle) collectionTitle = col.name;
                  }
                  if (Array.isArray(col.parts)) {
                    const parts = col.parts
                      .filter((i: any) => i && i.id && (i.release_date || i.poster_path))
                      .map((i: any) => ({ ...i, media_type: "movie" as const }));
                    collectionParts.push(...parts);
                  }
                }
              } catch {}
            }
          })
        );

        const uniqueMap = new Map<string, FranchiseTimelineItem>();
        collectionParts.forEach((item) => uniqueMap.set(itemKey(item), item));
        const merged = Array.from(uniqueMap.values()).sort(
          (a, b) => getTimelineTimestamp(a) - getTimelineTimestamp(b)
        );

        const meta: CollectionMeta = {
          title: collectionTitle,
          overview,
          posterPath: posterPath || merged[0]?.poster_path || null,
          backdropPath: backdropPath || merged.find((m) => m.backdrop_path)?.backdrop_path || null,
        };

        return { results: merged, nextPage: undefined, meta };
      } else {
        const fetchMethod = type === "company" ? tmdbService.discoverByCompany : tmdbService.discoverByKeyword;
        const [moviesData, tvData, companyDetails] = await Promise.all([
          fetchMethod(entityId, `page=${pageParam}&type=movie&sort_by=primary_release_date.asc`),
          fetchMethod(entityId, `page=${pageParam}&type=tv&sort_by=first_air_date.asc`),
          pageParam === 1 && type === "company"
            ? tmdbService.getCompany(entityId).catch(() => null)
            : Promise.resolve(null),
        ]);

        const movies = (moviesData.results || [])
          .filter((i: any) => {
            const title = i.title || i.name || "";
            const date = i.release_date || "";
            if (
              !date ||
              isJunkOrShort(title) ||
              !isStarWarsValid(title, franchiseName) ||
              !isMcuValid(title, date, franchiseName)
            ) {
              return false;
            }
            const isFuture = date > today;
            if (isFuture) {
              return Boolean(i.poster_path || title);
            }
            return Boolean(i.poster_path) && (i.vote_count === undefined || i.vote_count >= 15);
          })
          .map((i: any) => ({ ...i, media_type: "movie" as const }));

        const rawShows = (tvData.results || [])
          .filter((i: any) => {
            const title = i.title || i.name || "";
            const date = i.first_air_date || "";
            if (
              !date ||
              isJunkOrShort(title) ||
              !isStarWarsValid(title, franchiseName) ||
              !isMcuValid(title, date, franchiseName)
            ) {
              return false;
            }
            const isFuture = date > today;
            if (isFuture) {
              return Boolean(i.poster_path || title);
            }
            return Boolean(i.poster_path) && (i.vote_count === undefined || i.vote_count >= 10);
          })
          .map((i: any) => ({ ...i, media_type: "tv" as const }));

        const expandedShows: FranchiseTimelineItem[] = [];
        await Promise.all(
          rawShows.map(async (show: any) => {
            try {
              const details = await tmdbService.getTitleDetails("tv", show.id);
              const seasons = (details.seasons || []).filter(
                (s: any) => s.season_number > 0 && s.air_date && s.poster_path
              );
              if (seasons.length > 1) {
                seasons.forEach((season: any) => {
                  expandedShows.push({
                    ...show,
                    title: `${show.name} S${season.season_number}`,
                    name: `${show.name} S${season.season_number}`,
                    poster_path: season.poster_path || show.poster_path,
                    first_air_date: season.air_date,
                    vote_average: season.vote_average || show.vote_average,
                    media_type: "tv" as const,
                  });
                });
              } else {
                expandedShows.push(show);
              }
            } catch {
              expandedShows.push(show);
            }
          })
        );

        const merged = [...movies, ...expandedShows];
        const sortedForMeta = [...merged].sort(
          (a, b) => getTimelineTimestamp(a) - getTimelineTimestamp(b)
        );

        const moreMovies = moviesData.page < moviesData.total_pages;
        const moreTv = tvData.page < tvData.total_pages;
        const meta: CollectionMeta | undefined =
          pageParam === 1
            ? {
                title: companyDetails?.name || franchiseName,
                overview: companyDetails?.description || "",
                posterPath: sortedForMeta[0]?.poster_path || null,
                backdropPath: sortedForMeta.find((m) => m.backdrop_path)?.backdrop_path || null,
              }
            : undefined;

        return {
          results: merged,
          nextPage: (moreMovies || moreTv) && pageParam < 10 ? pageParam + 1 : undefined,
          meta,
        };
      }
    },
    getNextPageParam: (lastPage) => lastPage?.nextPage,
    initialPageParam: 1,
    enabled: !!entityId,
    staleTime: 1000 * 60 * 5,
  });

  const rawResults = data?.pages.flatMap((p) => p?.results || []) || [];

  const results = useMemo(() => {
    const uniqueMap = new Map<string, FranchiseTimelineItem>();
    rawResults.forEach((item) => uniqueMap.set(itemKey(item), item));
    return Array.from(uniqueMap.values()).sort(
      (a, b) => getTimelineTimestamp(a) - getTimelineTimestamp(b)
    );
  }, [rawResults]);

  const heroMeta = useMemo<CollectionMeta>(() => {
    const firstMeta = data?.pages[0]?.meta;
    return {
      title: firstMeta?.title || franchiseName,
      overview: firstMeta?.overview || "",
      posterPath: firstMeta?.posterPath || results[0]?.poster_path || null,
      backdropPath:
        firstMeta?.backdropPath ||
        results.find((r) => r.backdrop_path)?.backdrop_path ||
        results[0]?.poster_path ||
        null,
    };
  }, [data?.pages, franchiseName, results]);

  useEffect(() => {
    const imgPath = heroMeta.posterPath || heroMeta.backdropPath;
    if (!imgPath) return;
    extractDominantColor(`https://image.tmdb.org/t/p/w500${imgPath}`)
      .then((color) => {
        if (color) setDominantColor(color);
      })
      .catch(() => {});
  }, [heroMeta.posterPath, heroMeta.backdropPath]);

  const yearSpan = useMemo(() => {
    const years = results
      .map((r) => (r.release_date || r.first_air_date || "").slice(0, 4))
      .filter((y) => y.length === 4);
    if (years.length === 0) return null;
    const firstYear = years[0];
    const lastYear = years[years.length - 1];
    return firstYear === lastYear ? firstYear : `${firstYear} – ${lastYear}`;
  }, [results]);

  const fetchWatchedStatuses = useCallback(
    async (items: FranchiseTimelineItem[]) => {
      if (!user) return;
      const pending = items.filter((i) => !fetchedStatusRef.current.has(itemKey(i)));
      if (pending.length === 0) return;

      pending.forEach((i) => fetchedStatusRef.current.add(itemKey(i)));

      const entries = await Promise.all(
        pending.map(async (item) => {
          try {
            const res = await api.get(`/tracking/watched/status/${item.media_type}/${item.id}`);
            return [itemKey(item), res.data.watched as boolean] as const;
          } catch {
            return [itemKey(item), false] as const;
          }
        })
      );

      setWatchedMap((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
    },
    [user]
  );

  useEffect(() => {
    const released = results.filter((i) => !isUpcomingItem(i, today));
    if (released.length > 0) fetchWatchedStatuses(released);
  }, [results, today, fetchWatchedStatuses]);

  const handleToggleWatched = useCallback(
    async (e: React.MouseEvent, item: FranchiseTimelineItem) => {
      e.preventDefault();
      e.stopPropagation();
      if (isUpcomingItem(item, today)) return;
      if (!user) return router.push("/login");

      const key = itemKey(item);
      if (togglingIds.has(key)) return;

      setTogglingIds((prev) => new Set(prev).add(key));
      try {
        const res = await api.post("/tracking/watched/toggle", {
          tmdbId: String(item.id),
          mediaType: item.media_type,
        });
        setWatchedMap((prev) => ({ ...prev, [key]: res.data.watched }));
        queryClient.invalidateQueries({ queryKey: ["profile", "history"] });
        queryClient.invalidateQueries({ queryKey: ["profile", "stats"] });
        queryClient.invalidateQueries({ queryKey: ["watchlist"] });
        queryClient.invalidateQueries({ queryKey: ["franchise-card-progress"] });
        queryClient.invalidateQueries({ queryKey: ["title-details", item.media_type, String(item.id)] });
      } catch (err) {
        console.error("Failed to toggle watched:", err);
      } finally {
        setTogglingIds((prev) => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      }
    },
    [user, router, togglingIds, queryClient, today]
  );

  const releasedCount = useMemo(
    () => results.filter((i) => !isUpcomingItem(i, today)).length,
    [results, today]
  );

  const upcomingCount = results.length - releasedCount;

  const watchedCount = useMemo(
    () => results.filter((i) => !isUpcomingItem(i, today) && watchedMap[itemKey(i)]).length,
    [results, watchedMap, today]
  );

  const hasMovies = useMemo(
    () => results.some((r) => r.media_type === "movie"),
    [results]
  );
  const hasSeries = useMemo(
    () => results.some((r) => r.media_type === "tv"),
    [results]
  );

  const directCollectionUniverse = useMemo(
    () => findParentUniverseForCollection(type, entityId, results),
    [type, entityId, results]
  );

  const leadItem = results[0];
  const shouldFetchLeadDetails =
    type === "collection" &&
    !directCollectionUniverse &&
    Boolean(leadItem?.id) &&
    !decodeURIComponent(entityId).includes(",");

  const { data: leadTitleDetails } = useQuery({
    queryKey: ["title-universe-lead", leadItem?.media_type, String(leadItem?.id || "")],
    queryFn: () => tmdbService.getTitleDetails(leadItem.media_type, leadItem.id),
    enabled: shouldFetchLeadDetails,
    staleTime: 1000 * 60 * 60 * 24,
  });

  const parentUniverse = useMemo(
    () =>
      directCollectionUniverse ||
      findParentUniverseForCollection(type, entityId, results, leadTitleDetails),
    [directCollectionUniverse, type, entityId, results, leadTitleDetails]
  );

  const allMoviesOnly = results.length > 0 && results.every((r) => r.media_type === "movie");
  const countNoun = allMoviesOnly ? (results.length === 1 ? "Movie" : "Movies") : "Titles";
  const accentColor = dominantColor || "#22d3ee";

  return {
    user,
    today,
    results,
    heroMeta,
    yearSpan,
    releasedCount,
    upcomingCount,
    hasMovies,
    hasSeries,
    countNoun,
    accentColor,
    parentUniverse,
    watchedMap,
    togglingIds,
    watchedCount,
    handleToggleWatched,
    fetchNextPage,
    hasNextPage,
    loadingMore,
    isLoading,
    isFetching,
  };
}
