export interface FranchiseTimelineItem {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  media_type: "movie" | "tv";
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
}

export interface CollectionMeta {
  title?: string;
  overview?: string;
  posterPath?: string | null;
  backdropPath?: string | null;
}

export type FranchiseViewMode = "timeline" | "cards";
export type FranchiseStatusFilter = "all" | "unwatched" | "watched";
export type FranchiseMediaFilter = "all" | "movie" | "tv";
export type FranchiseSortOrder = "oldest" | "newest";

export interface FocusRequest {
  key: string;
  nonce: number;
}

export const itemKey = (item: FranchiseTimelineItem) =>
  `${item.media_type}-${item.id}-${item.first_air_date || item.release_date || "tba"}`;

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isUpcomingItem(item: FranchiseTimelineItem, today = getTodayIsoDate()): boolean {
  const date = item.release_date || item.first_air_date || "";
  if (!date) return true;
  return date > today;
}

export function getTimelineTimestamp(item: FranchiseTimelineItem): number {
  const date = item.release_date || item.first_air_date || "";
  if (!date) return Number.POSITIVE_INFINITY;
  const ts = new Date(date).getTime();
  return Number.isNaN(ts) ? Number.POSITIVE_INFINITY : ts;
}

export function withAlpha(color: string, alpha: number): string {
  if (color.startsWith("rgb(")) {
    return color.replace("rgb(", "rgba(").replace(")", `, ${alpha})`);
  }
  if (color.startsWith("#")) {
    const hex = color.slice(1);
    const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex;
    if (full.length === 6) {
      const r = parseInt(full.slice(0, 2), 16);
      const g = parseInt(full.slice(2, 4), 16);
      const b = parseInt(full.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return color;
}

export function isStarWarsValid(title: string, decodedName: string): boolean {
  if (decodedName !== "Star Wars") return true;
  const t = title.toLowerCase();
  if (t.includes("lego")) return false;
  const excluded = [
    "clone wars",
    "rebels",
    "bad batch",
    "resistance",
    "visions",
    "tales of the",
    "ewoks",
    "droids",
    "forces of destiny",
    "galaxy of adventures",
    "young jedi",
    "freemaker",
    "blips",
    "roll out",
    "micro-series",
  ];
  if (excluded.some((term) => t.includes(term))) return false;
  return (
    t.includes("star wars") ||
    t.includes("mandalorian") ||
    t.includes("andor") ||
    t.includes("ahsoka") ||
    t.includes("obi-wan") ||
    t.includes("obi wan") ||
    t.includes("boba fett") ||
    t.includes("acolyte") ||
    t.includes("skeleton crew")
  );
}

export function isMcuValid(title: string, releaseDate: string, decodedName: string): boolean {
  if (decodedName !== "MCU") return true;
  const year = parseInt(releaseDate?.slice(0, 4) || "0", 10);
  if (year < 2008) return false;
  const t = title.toLowerCase();
  const excluded = [
    "x-men",
    "x men",
    "silver surfer",
    "mutant x",
    "spider-man unlimited",
    "super hero squad",
    "iron man: armored",
    "avengers: earth's mightiest",
    "ultimate spider-man",
    "avengers assemble",
    "phineas and ferb",
    "animation",
    "animated series",
  ];
  return !excluded.some((term) => t.includes(term));
}

export function isJunkOrShort(title: string): boolean {
  const t = title.toLowerCase();
  const excluded = [
    "one-shot",
    "one shot",
    "oneshot",
    "fan's guide",
    "peter's to-do list",
    "team darryl",
    "team thor",
    "item 47",
    "groot's pursuit",
    "groot's first steps",
    "groot takes a bath",
    "magnum opus",
    "the little guy",
    "groot noses around",
    "are you footgroot",
    "the great bought",
    "bounty hunters",
    "assembled:",
    "marvel studios: assembled",
    "assembling a universe",
    "assembling",
    "mpower",
    "75 years",
    "expanding the universe",
    "director's cut",
    "behind the scenes",
    "making of",
  ];
  return excluded.some((term) => t.includes(term));
}
