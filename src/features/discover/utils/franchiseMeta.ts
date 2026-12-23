import { tmdbService } from "@/services/tmdb.service";
import { FranchiseDef } from "../data/franchises";
import { isJunkOrShort, isMcuValid, isStarWarsValid } from "./franchiseTimeline";

export interface FranchiseMeta {
  poster: string | null;
  backdrop: string | null;
  countLabel: string | null;
  yearSpan: string | null;
}

export function franchiseMetaQueryKey(f: FranchiseDef) {
  return ["franchise-meta-v6", f.type, f.id, f.name] as const;
}

function formatYearSpan(dates: string[]): string | null {
  const years = dates
    .map((d) => parseInt(d.slice(0, 4), 10))
    .filter((y) => !Number.isNaN(y) && y > 1900);
  if (years.length === 0) return null;
  const min = Math.min(...years);
  const max = Math.max(...years);
  return min === max ? String(min) : `${min}–${max}`;
}

export async function fetchFranchiseMeta(f: FranchiseDef): Promise<FranchiseMeta> {
  const today = new Date().toISOString().slice(0, 10);

  try {
    if (f.type === "collection") {
      const ids = f.id
        .toString()
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const collections = await Promise.all(
        ids.map(async (id) => {
          if (id.startsWith("movie:")) {
            const movieId = id.replace("movie:", "");
            const details = await tmdbService.getTitleDetails("movie", movieId).catch(() => null);
            return details ? { parts: [details] } : null;
          }
          return tmdbService.getCollection(id).catch(() => null);
        })
      );

      let poster: string | null = null;
      let backdrop: string | null = null;
      const allValidParts: any[] = [];

      for (const col of collections) {
        if (!col) continue;
        if (!poster && col.poster_path) {
          poster = `https://image.tmdb.org/t/p/w500${col.poster_path}`;
        }
        if (!backdrop && col.backdrop_path) {
          backdrop = `https://image.tmdb.org/t/p/w780${col.backdrop_path}`;
        }
        if (Array.isArray(col.parts)) {
          const validParts = col.parts.filter(
            (item: any) => item.release_date && item.poster_path
          );
          allValidParts.push(...validParts);
        }
      }

      if ((!poster || !backdrop) && allValidParts.length > 0) {
        const releasedParts = allValidParts.filter((p) => p.release_date <= today);
        const preferred = releasedParts[0] || allValidParts[0];
        if (!poster && preferred?.poster_path) {
          poster = `https://image.tmdb.org/t/p/w500${preferred.poster_path}`;
        }
        const backdropCandidate =
          releasedParts.find((p) => p.backdrop_path) ||
          allValidParts.find((p) => p.backdrop_path);
        if (!backdrop && backdropCandidate?.backdrop_path) {
          backdrop = `https://image.tmdb.org/t/p/w780${backdropCandidate.backdrop_path}`;
        }
      }

      const totalMovies = allValidParts.length;
      const yearSpan = formatYearSpan(allValidParts.map((p) => p.release_date || ""));

      return {
        poster,
        backdrop,
        countLabel:
          totalMovies > 0
            ? `${totalMovies} ${totalMovies === 1 ? "Movie" : "Movies"}`
            : null,
        yearSpan,
      };
    }

    const data =
      f.type === "keyword"
        ? await tmdbService.discoverByKeyword(f.id, "type=movie")
        : await tmdbService.discoverByCompany(f.id, "type=movie");

    const rawResults: any[] = data?.results || [];
    const validMovies = rawResults.filter((item: any) => {
      const title = item.title || item.name || "";
      const releaseDate = item.release_date || "";
      return (
        item.poster_path &&
        releaseDate &&
        !isJunkOrShort(title) &&
        isStarWarsValid(title, f.name) &&
        isMcuValid(title, releaseDate, f.name) &&
        (item.vote_count === undefined || item.vote_count >= 15)
      );
    });

    const releasedValid = validMovies.filter((item: any) => item.release_date <= today);
    const coverCandidate =
      releasedValid[0] ||
      validMovies[0] ||
      rawResults.find((item: any) => item.poster_path && (!item.release_date || item.release_date <= today)) ||
      rawResults.find((item: any) => item.poster_path);

    const totalPages = typeof data?.total_pages === "number" ? data.total_pages : 1;
    const totalCount =
      totalPages <= 1
        ? validMovies.length
        : typeof data?.total_results === "number"
          ? data.total_results
          : validMovies.length;

    const countLabel =
      totalPages <= 1
        ? totalCount > 0
          ? `${totalCount} ${totalCount === 1 ? "Title" : "Titles"}`
          : null
        : totalCount > 40
          ? "40+ Titles"
          : `${totalCount}+ Titles`;

    const yearSpan = formatYearSpan(
      (releasedValid.length > 0 ? releasedValid : validMovies).map((m) => m.release_date || "")
    );

    const backdropCandidate =
      releasedValid.find((item: any) => item.backdrop_path) ||
      validMovies.find((item: any) => item.backdrop_path) ||
      rawResults.find((item: any) => item.backdrop_path);

    return {
      poster: coverCandidate?.poster_path
        ? `https://image.tmdb.org/t/p/w500${coverCandidate.poster_path}`
        : null,
      backdrop: backdropCandidate?.backdrop_path
        ? `https://image.tmdb.org/t/p/w780${backdropCandidate.backdrop_path}`
        : null,
      countLabel,
      yearSpan,
    };
  } catch {
    return { poster: null, backdrop: null, countLabel: null, yearSpan: null };
  }
}
