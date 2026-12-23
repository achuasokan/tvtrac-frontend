import { api } from "@/lib/api";
import { tmdbService } from "@/services/tmdb.service";
import { FranchiseDef } from "../data/franchises";
import {
  FranchiseTimelineItem,
  getTimelineTimestamp,
  getTodayIsoDate,
  isJunkOrShort,
  isMcuValid,
  isStarWarsValid,
  isUpcomingItem,
  itemKey,
} from "./franchiseTimeline";

/**
 * Fetches all released (released_date <= today) items belonging to a curated franchise or TMDB collection,
 * deduplicated and sorted chronologically for saga progress counting.
 */
export async function fetchFranchiseReleasedItems(
  franchise: Pick<FranchiseDef, "type" | "id" | "name">
): Promise<FranchiseTimelineItem[]> {
  const today = getTodayIsoDate();
  const collected: FranchiseTimelineItem[] = [];

  if (franchise.type === "collection") {
    const ids = String(franchise.id)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    await Promise.all(
      ids.map(async (id) => {
        if (id.startsWith("movie:")) {
          const movieId = id.replace("movie:", "");
          const details = await tmdbService.getTitleDetails("movie", movieId).catch(() => null);
          if (details?.id && (details.release_date || details.poster_path || details.title)) {
            collected.push({ ...details, media_type: "movie" });
          }
        } else {
          const col = await tmdbService.getCollection(id).catch(() => null);
          if (Array.isArray(col?.parts)) {
            const parts = col.parts
              .filter((p: any) => p?.id && (p.release_date || p.poster_path))
              .map((p: any) => ({ ...p, media_type: "movie" as const }));
            collected.push(...parts);
          }
        }
      })
    );
  } else {
    const fetchMethod =
      franchise.type === "company"
        ? tmdbService.discoverByCompany
        : tmdbService.discoverByKeyword;

    const firstMovies = await fetchMethod(
      franchise.id,
      "page=1&type=movie&sort_by=primary_release_date.asc"
    ).catch(() => ({ results: [], total_pages: 1 }));
    const firstTv = await fetchMethod(
      franchise.id,
      "page=1&type=tv&sort_by=first_air_date.asc"
    ).catch(() => ({ results: [], total_pages: 1 }));

    const maxPages = Math.min(
      Math.max(firstMovies.total_pages || 1, firstTv.total_pages || 1),
      4
    );

    const extraPages = await Promise.all(
      Array.from({ length: Math.max(0, maxPages - 1) }, (_, idx) => idx + 2).map((p) =>
        Promise.all([
          p <= (firstMovies.total_pages || 1)
            ? fetchMethod(
                franchise.id,
                `page=${p}&type=movie&sort_by=primary_release_date.asc`
              ).catch(() => ({ results: [] }))
            : Promise.resolve({ results: [] }),
          p <= (firstTv.total_pages || 1)
            ? fetchMethod(
                franchise.id,
                `page=${p}&type=tv&sort_by=first_air_date.asc`
              ).catch(() => ({ results: [] }))
            : Promise.resolve({ results: [] }),
        ])
      )
    );

    const allMovieRaw = [
      ...(firstMovies.results || []),
      ...extraPages.flatMap(([m]) => m.results || []),
    ];
    const allTvRaw = [
      ...(firstTv.results || []),
      ...extraPages.flatMap(([, t]) => t.results || []),
    ];

    allMovieRaw.forEach((i: any) => {
      const title = i.title || i.name || "";
      const date = i.release_date || "";
      if (
        !date ||
        !i.poster_path ||
        (i.vote_count !== undefined && i.vote_count < 15) ||
        isJunkOrShort(title) ||
        !isStarWarsValid(title, franchise.name) ||
        !isMcuValid(title, date, franchise.name)
      ) {
        return;
      }
      collected.push({ ...i, media_type: "movie" });
    });

    allTvRaw.forEach((i: any) => {
      const title = i.name || i.title || "";
      const date = i.first_air_date || "";
      if (
        !date ||
        !i.poster_path ||
        (i.vote_count !== undefined && i.vote_count < 10) ||
        isJunkOrShort(title) ||
        !isStarWarsValid(title, franchise.name) ||
        !isMcuValid(title, date, franchise.name)
      ) {
        return;
      }
      collected.push({ ...i, media_type: "tv" });
    });
  }

  const uniqueMap = new Map<string, FranchiseTimelineItem>();
  collected.forEach((item) => {
    if (!isUpcomingItem(item, today)) {
      uniqueMap.set(itemKey(item), item);
    }
  });

  return Array.from(uniqueMap.values()).sort(
    (a, b) => getTimelineTimestamp(a) - getTimelineTimestamp(b)
  );
}

/**
 * Fetches watched status counts across all released items of a franchise for a signed-in user.
 */
export async function fetchFranchiseWatchedCount(
  items: FranchiseTimelineItem[]
): Promise<number> {
  if (items.length === 0) return 0;

  const statuses = await Promise.all(
    items.map(async (item) => {
      try {
        const res = await api.get(`/tracking/watched/status/${item.media_type}/${item.id}`);
        return Boolean(res.data?.watched);
      } catch {
        return false;
      }
    })
  );

  return statuses.filter(Boolean).length;
}
