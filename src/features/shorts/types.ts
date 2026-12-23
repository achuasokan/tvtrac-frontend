export interface TrailerItem {
  id: number;
  media_type: "movie" | "tv";
  title: string;
  overview: string;
  backdrop_path: string | null;
  poster_path: string | null;
  vote_average: number;
  release_date: string;
  genres: string[];
  trailer_key: string;
  trailer_name: string;
}

export const SHORTS_CACHE_KEY = "tvtrac_shorts_feed";

/**
 * In-memory Fisher-Yates shuffle so Shorts sessions start in varied order without extra storage overhead.
 */
export function shuffleTrailers(items: TrailerItem[]): TrailerItem[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
