"use client";

import { useCallback, useMemo } from "react";
import { api } from "@/lib/api";
import { RoulettePickButton, RoulettePickItem } from "@/components/ui/RoulettePickButton";

interface RandomPickButtonProps {
  ids: (string | number)[];
  mediaType: "tv" | "movie";
}

function formatRuntime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function mapToRouletteItem(details: any, mediaType: "tv" | "movie"): RoulettePickItem {
  const dateStr = details.release_date || details.first_air_date || "";
  let metaExtra: string | null = null;
  if (mediaType === "movie" && typeof details.runtime === "number" && details.runtime > 0) {
    metaExtra = formatRuntime(details.runtime);
  } else if (mediaType === "tv" && typeof details.number_of_seasons === "number" && details.number_of_seasons > 0) {
    metaExtra = `${details.number_of_seasons} ${details.number_of_seasons === 1 ? "Season" : "Seasons"}`;
  }

  const genres = Array.isArray(details.genres)
    ? details.genres
        .map((g: any) => (typeof g === "string" ? g : g?.name))
        .filter(Boolean)
        .slice(0, 2)
    : [];

  return {
    id: String(details.id),
    title: details.title || details.name || "Untitled",
    year: dateStr ? dateStr.split("-")[0] : "",
    rating:
      typeof details.vote_average === "number" && details.vote_average > 0
        ? details.vote_average
        : null,
    metaExtra,
    genres,
    overview: details.overview || "",
    posterUrl: details.poster_path ? `https://image.tmdb.org/t/p/w500${details.poster_path}` : null,
    backdropUrl: details.backdrop_path
      ? `https://image.tmdb.org/t/p/w500${details.backdrop_path}`
      : null,
    thumbPosterUrl: details.poster_path
      ? `https://image.tmdb.org/t/p/w300${details.poster_path}`
      : null,
    thumbBackdropUrl: details.backdrop_path
      ? `https://image.tmdb.org/t/p/w300${details.backdrop_path}`
      : null,
    href: `/title/${mediaType}/${details.id}`,
  };
}

export function RandomPickButton({ ids, mediaType }: RandomPickButtonProps) {
  const poolIds = useMemo(() => ids.map(String), [ids]);
  const poolKey = `${mediaType}:${poolIds.join(",")}`;

  const resolveBatch = useCallback(
    async (batchIds: string[]): Promise<Record<string, RoulettePickItem | undefined>> => {
      const res = await api.post("/tmdb/batch", {
        items: batchIds.map((tmdbId) => ({ tmdbId, mediaType })),
      });
      const detailsMap = res.data || {};
      const mapped: Record<string, RoulettePickItem | undefined> = {};

      batchIds.forEach((id) => {
        const d = detailsMap[`${mediaType}-${id}`];
        if (d && d.id && (d.poster_path || d.backdrop_path)) {
          mapped[id] = mapToRouletteItem(d, mediaType);
        }
      });

      return mapped;
    },
    [mediaType]
  );

  return (
    <RoulettePickButton
      poolIds={poolIds}
      poolKey={poolKey}
      cacheScope={mediaType}
      resolveBatch={resolveBatch}
      requireArtwork
      buttonTitle={`Pick a random ${mediaType === "movie" ? "movie" : "show"}`}
      buttonLabel="Pick"
      shufflingText={`Shuffling ${mediaType === "movie" ? "movies" : "shows"}...`}
      pickingText="Picking..."
      eyebrowText="Random Pick"
      actionLabel="Let's Go"
      errorText="Couldn't shuffle your watchlist. Try again."
    />
  );
}
