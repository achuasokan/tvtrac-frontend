export type FilterMediaType = "tv" | "movie" | "anime";

export interface FilterTmdbItem {
  id: number;
  title?: string;
  name?: string;
  poster_path: string;
  backdrop_path: string;
  vote_average: number;
  release_date?: string;
  first_air_date?: string;
  media_type: "movie" | "tv";
}

export interface FilterOption {
  value: string;
  label: string;
}

export interface AnimeGenreDef {
  id: string;
  name: string;
  genreId: string;
}

export const ANIME_GENRES: AnimeGenreDef[] = [
  { id: "shonen", name: "Shonen (Action)", genreId: "16,10759" },
  { id: "seinen", name: "Seinen (Mature / Drama)", genreId: "16,18" },
  { id: "fantasy", name: "Fantasy & Isekai", genreId: "16,10765" },
  { id: "mecha", name: "Sci-Fi & Mecha", genreId: "16,10765" },
  { id: "slice_of_life", name: "Slice of Life & Comedy", genreId: "16,35" },
  { id: "romance", name: "Romance & Shojo", genreId: "16,18,35" },
  { id: "psychological", name: "Psychological & Mystery", genreId: "16,9648" },
  { id: "crime", name: "Crime & Thriller", genreId: "16,80" },
  { id: "supernatural", name: "Supernatural & Action", genreId: "16,10765,10759" },
  { id: "kids", name: "Kids & Family", genreId: "16,10762" },
];

export const PLATFORMS = [
  { id: "8", name: "Netflix" },
  { id: "9", name: "Amazon Prime" },
  { id: "122", name: "Hotstar" },
  { id: "119", name: "Amazon Video" },
  { id: "350", name: "Apple TV+" },
  { id: "337", name: "Disney+" },
  { id: "1899", name: "Max" },
  { id: "15", name: "Hulu" },
  { id: "386", name: "Peacock" },
  { id: "531", name: "Paramount+" },
  { id: "283", name: "Crunchyroll" },
  { id: "344", name: "Rakuten Viki" },
  { id: "vivamax", name: "Vivamax" },
  { id: "iwanttfc", name: "iWantTFC" },
  { id: "158", name: "Viu" },
  { id: "118", name: "HBO GO" },
  { id: "430", name: "WeTV" },
  { id: "11", name: "MUBI" },
  { id: "99", name: "Shudder" },
  { id: "526", name: "AMC+" },
  { id: "43", name: "Starz" },
  { id: "37", name: "Showtime" },
  { id: "34", name: "MGM+" },
  { id: "73", name: "Tubi TV" },
  { id: "300", name: "Pluto TV" },
  { id: "220", name: "JioCinema" },
  { id: "232", name: "ZEE5" },
  { id: "237", name: "Sony Liv" },
  { id: "309", name: "Sun Nxt" },
  { id: "532", name: "Aha" },
  { id: "319", name: "Hoichoi" },
  { id: "559", name: "Lionsgate Play" },
] as const;

export const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi" },
  { code: "ml", name: "Malayalam" },
  { code: "ta", name: "Tamil" },
  { code: "te", name: "Telugu" },
  { code: "kn", name: "Kannada" },
  { code: "bn", name: "Bengali" },
  { code: "mr", name: "Marathi" },
  { code: "pa", name: "Punjabi" },
  { code: "ur", name: "Urdu" },
  { code: "gu", name: "Gujarati" },
  { code: "ko", name: "Korean" },
  { code: "ja", name: "Japanese" },
  { code: "es", name: "Spanish" },
  { code: "fr", name: "French" },
  { code: "de", name: "German" },
  { code: "it", name: "Italian" },
  { code: "pt", name: "Portuguese" },
  { code: "tr", name: "Turkish" },
  { code: "zh", name: "Chinese" },
  { code: "ru", name: "Russian" },
  { code: "th", name: "Thai" },
  { code: "id", name: "Indonesian" },
  { code: "tl", name: "Tagalog (Filipino)" },
  { code: "ar", name: "Arabic" },
  { code: "sv", name: "Swedish" },
  { code: "da", name: "Danish" },
] as const;

export const TV_STATUSES = [
  { id: "0", name: "Returning Series" },
  { id: "1", name: "Planned" },
  { id: "2", name: "In Production" },
  { id: "3", name: "Ended" },
  { id: "4", name: "Canceled" },
  { id: "5", name: "Pilot" },
] as const;

export const TV_GENRES = [
  { id: "10759", name: "Action & Adventure" },
  { id: "16", name: "Animation" },
  { id: "35", name: "Comedy" },
  { id: "80", name: "Crime" },
  { id: "99", name: "Documentary" },
  { id: "18", name: "Drama" },
  { id: "10751", name: "Family" },
  { id: "10762", name: "Kids" },
  { id: "9648", name: "Mystery" },
  { id: "10763", name: "News" },
  { id: "10764", name: "Reality" },
  { id: "10765", name: "Sci-Fi & Fantasy" },
  { id: "10766", name: "Soap" },
  { id: "10767", name: "Talk" },
  { id: "10768", name: "War & Politics" },
  { id: "37", name: "Western" },
] as const;

export const MOVIE_GENRES = [
  { id: "28", name: "Action" },
  { id: "12", name: "Adventure" },
  { id: "16", name: "Animation" },
  { id: "35", name: "Comedy" },
  { id: "80", name: "Crime" },
  { id: "99", name: "Documentary" },
  { id: "18", name: "Drama" },
  { id: "10751", name: "Family" },
  { id: "14", name: "Fantasy" },
  { id: "36", name: "History" },
  { id: "27", name: "Horror" },
  { id: "10402", name: "Music" },
  { id: "9648", name: "Mystery" },
  { id: "10749", name: "Romance" },
  { id: "878", name: "Science Fiction" },
  { id: "10770", name: "TV Movie" },
  { id: "53", name: "Thriller" },
  { id: "10752", name: "War" },
  { id: "37", name: "Western" },
] as const;

export const PLATFORM_OPTIONS: FilterOption[] = [
  { value: "", label: "Any Platform" },
  ...PLATFORMS.map((p) => ({ value: p.id, label: p.name })),
];

export const STATUS_OPTIONS: FilterOption[] = [
  { value: "", label: "Any Status" },
  ...TV_STATUSES.map((s) => ({ value: s.id, label: s.name })),
];

export const RATING_OPTIONS: FilterOption[] = [
  { value: "0", label: "Any Rating" },
  { value: "5", label: "5+ Stars" },
  { value: "6", label: "6+ Stars" },
  { value: "7", label: "7+ Stars" },
  { value: "8", label: "8+ Stars" },
  { value: "9", label: "9+ Stars" },
];

export const MATURITY_OPTIONS_TV: FilterOption[] = [
  { value: "", label: "Any Maturity" },
  { value: "TV-Y", label: "TV-Y (All Children)" },
  { value: "TV-G", label: "TV-G (General Audience)" },
  { value: "TV-PG", label: "TV-PG (Parental Guidance)" },
  { value: "TV-14", label: "TV-14 (Teens 14+)" },
  { value: "TV-MA", label: "TV-MA (Mature 17+ / Adults)" },
];

export const MATURITY_OPTIONS_MOVIE: FilterOption[] = [
  { value: "", label: "Any Maturity" },
  { value: "G", label: "G (General Audience)" },
  { value: "PG", label: "PG (Parental Guidance)" },
  { value: "PG-13", label: "PG-13 (Teens 13+)" },
  { value: "R", label: "R (Mature 17+)" },
  { value: "NC-17", label: "NC-17 (Adults Only 18+)" },
];

export function getLanguageOptions(type: FilterMediaType): FilterOption[] {
  return [
    { value: "", label: type === "anime" ? "Japanese (Default)" : "Any Language" },
    ...LANGUAGES.map((l) => ({ value: l.code, label: l.name })),
  ];
}

export function getGenreOptions(type: FilterMediaType): FilterOption[] {
  const source = type === "anime" ? ANIME_GENRES : type === "tv" ? TV_GENRES : MOVIE_GENRES;
  return [
    { value: "", label: type === "anime" ? "All Anime Genres" : "Any Genre" },
    ...source.map((g) => ({ value: g.id, label: g.name })),
  ];
}

export function getMaturityOptions(type: FilterMediaType): FilterOption[] {
  return type === "tv" || type === "anime" ? MATURITY_OPTIONS_TV : MATURITY_OPTIONS_MOVIE;
}

const INDIAN_PROVIDERS = new Set(["122", "220", "232", "237", "309", "532", "319", "559"]);
const INDIAN_LANGS = new Set(["hi", "ml", "ta", "te", "kn", "bn", "mr", "pa", "ur", "gu"]);
const PH_PROVIDERS = new Set(["158", "118", "430", "581", "159"]);
const PH_LANGS = new Set(["tl"]);

export function resolveWatchRegion(provider: string, language: string): "PH" | "IN" | "US" {
  if (PH_PROVIDERS.has(provider) || PH_LANGS.has(language)) return "PH";
  if (INDIAN_PROVIDERS.has(provider) || INDIAN_LANGS.has(language)) return "IN";
  return "US";
}
