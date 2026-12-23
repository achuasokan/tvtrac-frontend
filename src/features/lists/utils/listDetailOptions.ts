export const SORT_OPTIONS = [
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

export type SortOption = (typeof SORT_OPTIONS)[number]["value"];
export type MediaFilter = "all" | "movie" | "tv";
export type ViewMode = "grid" | "list";

export const VALID_SORTS = new Set<string>(SORT_OPTIONS.map((o) => o.value));

export function getReleaseTimestamp(detail: any): number | null {
  const rawDate = detail?.release_date || detail?.first_air_date;
  if (!rawDate) return null;
  const ts = new Date(rawDate).getTime();
  return Number.isNaN(ts) ? null : ts;
}

export function getActiveSortLabel(sortBy: SortOption): string {
  const active = SORT_OPTIONS.find((o) => o.value === sortBy);
  return (active && "shortLabel" in active ? active.shortLabel : active?.label) || "Default Order";
}
