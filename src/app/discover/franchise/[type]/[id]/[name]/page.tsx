"use client";

import { useEffect, useLayoutEffect, useState, useRef, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { api } from "@/lib/api";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { tmdbService } from "@/services/tmdb.service";
import { extractDominantColor } from "@/utils/colorExtractor";
import { ArrowLeft, Calendar, Star, LayoutGrid, GitCommitHorizontal, Check, Eye } from "lucide-react";

interface TmdbItem {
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

interface CollectionMeta {
  title?: string;
  overview?: string;
  posterPath?: string | null;
  backdropPath?: string | null;
}

type ViewMode = "timeline" | "cards";

const timelineScrollCache = new Map<string, number>();

const itemKey = (item: TmdbItem) => `${item.media_type}-${item.id}-${item.first_air_date || item.release_date || ""}`;

function withAlpha(color: string, alpha: number): string {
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

function ProjectorBeamTrack({ accentColor }: { accentColor: string }) {
  return (
    <div
      className="absolute pointer-events-none overflow-hidden"
      style={{ top: "calc(50% - 8px)", left: 100, right: 0, height: 16 }}
    >
      <div
        className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px]"
        style={{
          background: `linear-gradient(to right, ${withAlpha(accentColor, 0.55)}, ${withAlpha(
            accentColor,
            0.35
          )}, rgba(39, 39, 42, 0.6))`,
        }}
      />
      <div
        className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px blur-[0.5px]"
        style={{ backgroundColor: withAlpha(accentColor, 0.45) }}
      />

      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <motion.div
          key={i}
          className="absolute rounded-full blur-[0.5px]"
          style={{
            top: `${6 + (i % 3) * 2}px`,
            width: i % 2 === 0 ? 2.5 : 1.5,
            height: i % 2 === 0 ? 2.5 : 1.5,
            backgroundColor: withAlpha(accentColor, 0.75),
          }}
          initial={{ x: "-10%", opacity: 0 }}
          animate={{
            x: ["0%", "1200%"],
            opacity: [0, 0.8, 0.8, 0],
            y: [0, i % 2 === 0 ? -2 : 2, 0],
          }}
          transition={{
            duration: 7 + i * 1.4,
            repeat: Infinity,
            ease: "linear",
            delay: i * 0.8,
          }}
        />
      ))}
    </div>
  );
}

function ProjectorStartLens({ accentColor }: { accentColor: string }) {
  return (
    <motion.div
      className="relative z-20 flex-none flex flex-col items-center justify-center"
      style={{ width: 100, height: "100%" }}
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <div
        className="absolute z-10 flex h-9 w-9 items-center justify-center rounded-full border bg-[#050505]"
        style={{
          top: "calc(50% - 18px)",
          borderColor: withAlpha(accentColor, 0.75),
          boxShadow: `0 0 24px ${withAlpha(accentColor, 0.55)}`,
        }}
      >
        <div
          className="absolute -left-6 right-0 h-0.5 blur-[1px] pointer-events-none"
          style={{ backgroundColor: withAlpha(accentColor, 0.8) }}
        />
        <motion.div
          className="absolute inset-0 rounded-full border"
          style={{ borderColor: withAlpha(accentColor, 0.8) }}
          animate={{ scale: [1, 1.35, 1], opacity: [0.8, 0, 0.8] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
        />
        <div
          className="relative flex h-5 w-5 items-center justify-center rounded-full border overflow-hidden"
          style={{
            backgroundColor: withAlpha(accentColor, 0.18),
            borderColor: withAlpha(accentColor, 0.9),
            color: accentColor,
          }}
        >
          <motion.svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="w-3.5 h-3.5"
            animate={{ rotate: 360 }}
            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 3v6M19.79 7.5l-5.19 3M19.79 16.5l-5.19-3M12 21v-6M4.21 16.5l5.19-3M4.21 7.5l5.19 3" />
          </motion.svg>
        </div>
      </div>

      <div
        className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-center"
        style={{ top: "calc(50% + 22px)" }}
      >
        <p
          className="text-[8px] font-black uppercase tracking-[0.25em] flex items-center gap-1 justify-center"
          style={{ color: accentColor }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full animate-ping inline-block"
            style={{ backgroundColor: accentColor }}
          />
          START
        </p>
      </div>
    </motion.div>
  );
}

function CameraApertureNode({ isWatched, accentColor }: { isWatched: boolean; accentColor: string }) {
  return (
    <motion.div
      className={`absolute z-10 flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-300 ${
        isWatched ? "" : "border-zinc-700 bg-[#050505] text-zinc-600 group-hover:text-white"
      }`}
      style={{
        top: "calc(50% - 12px)",
        left: "calc(50% - 12px)",
        ...(isWatched
          ? {
              borderColor: accentColor,
              backgroundColor: withAlpha(accentColor, 0.2),
              boxShadow: `0 0 18px ${withAlpha(accentColor, 0.85)}`,
              color: accentColor,
            }
          : {}),
      }}
      animate={isWatched ? { scale: [1, 1.15, 1] } : { scale: 1 }}
      whileHover={{ scale: 1.35, rotate: 45 }}
      transition={{ duration: 0.3 }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
        <circle cx="12" cy="12" r="8" />
        <path d="M14.5 9l-5 6M9.5 9l5 6" strokeLinecap="round" />
      </svg>
      {isWatched && (
        <motion.div
          className="absolute inset-0 rounded-full border"
          style={{ borderColor: accentColor }}
          animate={{ scale: [1, 1.5], opacity: [0.8, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
        />
      )}
    </motion.div>
  );
}

function SpotlightCone({
  isTop,
  isWatched,
  accentColor,
}: {
  isTop: boolean;
  isWatched: boolean;
  accentColor: string;
}) {
  if (!isWatched) return null;

  return (
    <motion.div
      className="absolute left-1/2 -translate-x-1/2 pointer-events-none z-[2]"
      style={{
        width: 140,
        ...(isTop
          ? {
              bottom: "50%",
              height: "calc(50% - 38px)",
              clipPath: "polygon(42% 100%, 58% 100%, 100% 0, 0 0)",
            }
          : {
              top: "50%",
              height: "calc(50% - 38px)",
              clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)",
            }),
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: [0.35, 0.65, 0.45] }}
      transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
    >
      <div
        className="w-full h-full blur-xs"
        style={{
          background: `linear-gradient(${isTop ? "to top" : "to bottom"}, ${withAlpha(
            accentColor,
            0.32
          )}, ${withAlpha(accentColor, 0.14)}, transparent)`,
        }}
      />
    </motion.div>
  );
}

function MobileProjectorBeamTrack({ accentColor }: { accentColor: string }) {
  return (
    <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-4 pointer-events-none overflow-hidden">
      <div
        className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px]"
        style={{
          background: `linear-gradient(to bottom, ${withAlpha(accentColor, 0.55)}, ${withAlpha(
            accentColor,
            0.35
          )}, rgba(39, 39, 42, 0.6))`,
        }}
      />
      <div
        className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px blur-[0.5px]"
        style={{ backgroundColor: withAlpha(accentColor, 0.45) }}
      />

      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <motion.div
          key={i}
          className="absolute rounded-full blur-[0.5px]"
          style={{
            left: `${5 + (i % 3) * 2}px`,
            width: i % 2 === 0 ? 2.5 : 1.5,
            height: i % 2 === 0 ? 2.5 : 1.5,
            backgroundColor: withAlpha(accentColor, 0.75),
          }}
          initial={{ top: "-2%", opacity: 0 }}
          animate={{
            top: ["0%", "100%"],
            opacity: [0, 0.8, 0.8, 0],
            x: [0, i % 2 === 0 ? -2 : 2, 0],
          }}
          transition={{
            duration: 9 + i * 1.6,
            repeat: Infinity,
            ease: "linear",
            delay: i * 0.9,
          }}
        />
      ))}
    </div>
  );
}

function MobileProjectorStartLens({ accentColor }: { accentColor: string }) {
  return (
    <motion.div
      className="relative z-20 flex flex-col items-center justify-center pb-5"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <div
        className="relative z-10 flex h-9 w-9 items-center justify-center rounded-full border bg-[#050505]"
        style={{
          borderColor: withAlpha(accentColor, 0.75),
          boxShadow: `0 0 24px ${withAlpha(accentColor, 0.55)}`,
        }}
      >
        <div
          className="absolute -top-4 bottom-0 w-0.5 blur-[1px] pointer-events-none"
          style={{ backgroundColor: withAlpha(accentColor, 0.8) }}
        />

        <motion.div
          className="absolute inset-0 rounded-full border"
          style={{ borderColor: withAlpha(accentColor, 0.8) }}
          animate={{ scale: [1, 1.35, 1], opacity: [0.8, 0, 0.8] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
        />

        <div
          className="relative flex h-5 w-5 items-center justify-center rounded-full border overflow-hidden"
          style={{
            backgroundColor: withAlpha(accentColor, 0.18),
            borderColor: withAlpha(accentColor, 0.9),
            color: accentColor,
          }}
        >
          <motion.svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="w-3.5 h-3.5"
            animate={{ rotate: 360 }}
            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 3v6M19.79 7.5l-5.19 3M19.79 16.5l-5.19-3M12 21v-6M4.21 16.5l5.19-3M4.21 7.5l5.19 3" />
          </motion.svg>
        </div>
      </div>

      <p
        className="mt-2 text-[8px] font-black uppercase tracking-[0.25em] flex items-center gap-1 justify-center"
        style={{ color: accentColor }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full animate-ping inline-block"
          style={{ backgroundColor: accentColor }}
        />
        START
      </p>
    </motion.div>
  );
}

function MobileSpotlightCone({
  isLeft,
  isWatched,
  accentColor,
}: {
  isLeft: boolean;
  isWatched: boolean;
  accentColor: string;
}) {
  if (!isWatched) return null;

  return (
    <motion.div
      className="absolute top-1/2 -translate-y-1/2 pointer-events-none z-[2]"
      style={{
        height: 112,
        ...(isLeft
          ? {
              right: "50%",
              width: "calc(50% - 20px)",
              clipPath: "polygon(100% 42%, 100% 58%, 0 100%, 0 0)",
            }
          : {
              left: "50%",
              width: "calc(50% - 20px)",
              clipPath: "polygon(0 42%, 0 58%, 100% 100%, 100% 0)",
            }),
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: [0.35, 0.65, 0.45] }}
      transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
    >
      <div
        className="w-full h-full blur-xs"
        style={{
          background: `linear-gradient(${isLeft ? "to left" : "to right"}, ${withAlpha(
            accentColor,
            0.32
          )}, ${withAlpha(accentColor, 0.14)}, transparent)`,
        }}
      />
    </motion.div>
  );
}

function WatchedBadgeButton({
  isWatched,
  isToggling,
  onClick,
  accentColor,
}: {
  isWatched: boolean;
  isToggling: boolean;
  onClick: (e: React.MouseEvent) => void;
  accentColor: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isToggling}
      title={isWatched ? "Mark as unwatched" : "Mark as watched"}
      aria-label={isWatched ? "Mark as unwatched" : "Mark as watched"}
      className={`flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 hover:scale-110 cursor-pointer ${
        isWatched ? "" : "border-white/20 bg-black/60 text-white/80 hover:border-white/50"
      }`}
      style={
        isWatched
          ? {
              borderColor: withAlpha(accentColor, 0.85),
              backgroundColor: withAlpha(accentColor, 0.28),
              color: accentColor,
              boxShadow: `0 0 14px ${withAlpha(accentColor, 0.55)}`,
            }
          : undefined
      }
    >
      {isToggling ? (
        <div className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      ) : isWatched ? (
        <Check className="h-3.5 w-3.5 stroke-[2.75]" style={{ color: accentColor }} />
      ) : (
        <Eye className="h-3.5 w-3.5 text-white/80" />
      )}
    </button>
  );
}

function isStarWarsValid(title: string, decodedName: string) {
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

function isMcuValid(title: string, releaseDate: string, decodedName: string) {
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

function isJunkOrShort(title: string) {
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

export default function FranchiseTimelinePage() {
  const router = useRouter();
  const params = useParams();
  const type = params.type as string;
  const entityId = params.id as string;
  const franchiseName = decodeURIComponent(params.name as string);
  const { user } = useSelector((state: RootState) => state.auth);
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState<ViewMode>("timeline");
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dominantColor, setDominantColor] = useState<string | null>(null);
  const [watchedMap, setWatchedMap] = useState<Record<string, boolean>>({});
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());

  const scrollCacheKey = `${type}:${entityId}`;
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const fetchedStatusRef = useRef<Set<string>>(new Set());
  const lastScrollLeftRef = useRef(0);
  const hasRestoredScrollRef = useRef(false);
  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasDragged: false,
  });

  // Restore view mode (?view=cards) from URL before paint
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const paramView = new URLSearchParams(window.location.search).get("view");
    if (paramView === "cards") {
      setViewMode("cards");
    }
  }, []);

  const handleViewModeChange = (nextMode: ViewMode) => {
    if (nextMode === viewMode) return;
    if (nextMode === "timeline") {
      hasRestoredScrollRef.current = false;
    }
    setViewMode(nextMode);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (nextMode === "cards") {
        params.set("view", "cards");
      } else {
        params.delete("view");
      }
      const qs = params.toString() ? `?${params.toString()}` : "";
      window.history.replaceState(null, "", `${window.location.pathname}${qs}`);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 100);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage: loadingMore,
    isLoading,
    isFetching,
  } = useInfiniteQuery({
    queryKey: ["franchise-timeline-v2", type, entityId, franchiseName],
    queryFn: async ({ pageParam = 1 }) => {
      if (type === "collection") {
        const collectionIds = decodeURIComponent(entityId).split(",");
        const collectionParts: TmdbItem[] = [];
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
                if (details && details.id && details.release_date && details.poster_path) {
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
                      .filter((i: any) => i.release_date && i.poster_path)
                      .map((i: any) => ({ ...i, media_type: "movie" as const }));
                    collectionParts.push(...parts);
                  }
                }
              } catch {}
            }
          })
        );

        const uniqueMap = new Map<string, TmdbItem>();
        collectionParts.forEach((item) => uniqueMap.set(itemKey(item), item));
        const merged = Array.from(uniqueMap.values()).sort(
          (a, b) =>
            new Date(a.release_date || a.first_air_date || 0).getTime() -
            new Date(b.release_date || b.first_air_date || 0).getTime()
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
          .filter(
            (i: any) =>
              i.release_date &&
              i.poster_path &&
              !isJunkOrShort(i.title || i.name || "") &&
              isStarWarsValid(i.title || i.name || "", franchiseName) &&
              isMcuValid(i.title || i.name || "", i.release_date || "", franchiseName) &&
              (i.vote_count === undefined || i.vote_count >= 15)
          )
          .map((i: any) => ({ ...i, media_type: "movie" as const }));

        const rawShows = (tvData.results || [])
          .filter(
            (i: any) =>
              i.first_air_date &&
              i.poster_path &&
              !isJunkOrShort(i.title || i.name || "") &&
              isStarWarsValid(i.title || i.name || "", franchiseName) &&
              isMcuValid(i.title || i.name || "", i.first_air_date || "", franchiseName) &&
              (i.vote_count === undefined || i.vote_count >= 10)
          )
          .map((i: any) => ({ ...i, media_type: "tv" as const }));

        const expandedShows: TmdbItem[] = [];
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
          (a, b) =>
            new Date(a.release_date || a.first_air_date || 0).getTime() -
            new Date(b.release_date || b.first_air_date || 0).getTime()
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
    const uniqueMap = new Map<string, TmdbItem>();
    rawResults.forEach((item) => uniqueMap.set(itemKey(item), item));
    return Array.from(uniqueMap.values()).sort(
      (a, b) =>
        new Date(a.release_date || a.first_air_date || 0).getTime() -
        new Date(b.release_date || b.first_air_date || 0).getTime()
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
    if (results.length === 0) return null;
    const firstYear = (results[0].release_date || results[0].first_air_date || "").slice(0, 4);
    const lastYear = (
      results[results.length - 1].release_date ||
      results[results.length - 1].first_air_date ||
      ""
    ).slice(0, 4);
    if (!firstYear) return null;
    if (!lastYear || firstYear === lastYear) return firstYear;
    return `${firstYear} – ${lastYear}`;
  }, [results]);

  const fetchWatchedStatuses = useCallback(
    async (items: TmdbItem[]) => {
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
    if (results.length > 0) fetchWatchedStatuses(results);
  }, [results, fetchWatchedStatuses]);

  const handleToggleWatched = async (e: React.MouseEvent, item: TmdbItem) => {
    e.preventDefault();
    e.stopPropagation();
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
  };

  const watchedCount = useMemo(
    () => results.filter((i) => watchedMap[itemKey(i)]).length,
    [results, watchedMap]
  );

  // Desktop: mouse wheel scrolls horizontally when timeline has room in that direction
  useEffect(() => {
    if (viewMode !== "timeline") return;
    const el = scrollContainerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const canScrollRight = e.deltaY > 0 && el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
      const canScrollLeft = e.deltaY < 0 && el.scrollLeft > 2;
      if (canScrollRight || canScrollLeft) {
        e.preventDefault();
        el.scrollLeft += e.deltaY * 1.5;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [isLoading, viewMode]);

  // Restore desktop horizontal scrollLeft before paint and save on unmount / view switch
  useLayoutEffect(() => {
    if (viewMode !== "timeline" || isLoading || results.length === 0 || hasRestoredScrollRef.current) return;
    const el = scrollContainerRef.current;
    if (!el) return;

    const saved = timelineScrollCache.get(scrollCacheKey);
    if (saved && saved > 0) {
      el.scrollLeft = saved;
      lastScrollLeftRef.current = saved;
    }
    hasRestoredScrollRef.current = true;
  }, [viewMode, isLoading, results.length, scrollCacheKey]);

  // Infinite scroll & horizontal scroll tracking on timeline
  useEffect(() => {
    if (viewMode !== "timeline") return;
    const el = scrollContainerRef.current;
    if (!el) return;
    const onScroll = () => {
      lastScrollLeftRef.current = el.scrollLeft;
      const nearEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 400;
      if (nearEnd && hasNextPage && !isFetching) {
        fetchNextPage();
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      timelineScrollCache.set(scrollCacheKey, lastScrollLeftRef.current);
    };
  }, [hasNextPage, isFetching, fetchNextPage, viewMode, scrollCacheKey]);

  const handleTimelineMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !scrollContainerRef.current) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.pageX,
      scrollLeft: scrollContainerRef.current.scrollLeft,
      hasDragged: false,
    };
  };

  const handleTimelineMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDown || !scrollContainerRef.current) return;
    const delta = e.pageX - dragStateRef.current.startX;
    if (Math.abs(delta) > 5) {
      if (!dragStateRef.current.hasDragged) {
        dragStateRef.current.hasDragged = true;
        setIsDragging(true);
      }
      e.preventDefault();
      scrollContainerRef.current.scrollLeft = dragStateRef.current.scrollLeft - delta;
    }
  };

  const stopTimelineDragging = () => {
    dragStateRef.current.isDown = false;
    setIsDragging(false);
    setTimeout(() => {
      dragStateRef.current.hasDragged = false;
    }, 0);
  };

  const handleTimelineClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragStateRef.current.hasDragged) {
      e.preventDefault();
      e.stopPropagation();
      dragStateRef.current.hasDragged = false;
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center bg-[#050505] text-white min-h-screen">
        <div className="h-9 w-9 rounded-full border-4 border-zinc-800 border-t-amber-500 animate-spin shadow-[0_0_15px_rgba(245,158,11,0.4)]" />
        <p className="mt-4 text-amber-400/90 font-bold tracking-[0.25em] uppercase text-xs">
          Loading Collection...
        </p>
      </div>
    );
  }

  const allMoviesOnly = results.length > 0 && results.every((r) => r.media_type === "movie");
  const countNoun = allMoviesOnly ? (results.length === 1 ? "Movie" : "Movies") : "Titles";
  const accentColor = dominantColor || "#22d3ee";

  return (
    <div className="min-h-screen bg-[#050505] text-white relative pb-28 md:pb-32 outline-none">
      {/* Top Navigation Bar */}
      <div
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
          isScrolled ? "bg-[#050505]/95 backdrop-blur-md" : "bg-transparent"
        }`}
      >
        <div className="h-16 md:h-20 px-4 sm:px-6 flex items-center justify-between max-w-[2000px] mx-auto">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Back"
            className="group w-10 h-10 flex items-center justify-center rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900/90 hover:bg-zinc-850 text-zinc-400 hover:text-white border border-zinc-800/90 hover:border-[#2dd4bf]/50 hover:shadow-[0_0_15px_rgba(45,212,191,0.18)] active:scale-95 transition-all duration-200 cursor-pointer shrink-0 outline-none focus:outline-none focus:ring-0 backdrop-blur-md"
          >
            <ArrowLeft className="w-5 h-5 text-zinc-400 group-hover:text-white group-hover:-translate-x-0.5 transition-transform duration-200" />
          </button>

          <h2
            className={`text-sm sm:text-base font-bold tracking-widest uppercase text-white transition-opacity duration-300 truncate max-w-[55vw] ${
              isScrolled ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          >
            {franchiseName}
          </h2>

          <div className="w-10 shrink-0" />
        </div>
      </div>

      {/* Hero Section (Collection Info) */}
      <div className="relative min-h-[300px] sm:min-h-[420px] md:min-h-[480px] w-full flex items-end overflow-hidden">
        {heroMeta.backdropPath ? (
          <img
            src={`https://image.tmdb.org/t/p/original${heroMeta.backdropPath}`}
            alt={franchiseName}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 w-full h-full bg-zinc-900" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/70 to-black/25" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-[#050505]/45 to-transparent opacity-85" />

        <div className="relative z-10 w-full px-4 sm:px-8 md:px-16 pt-20 pb-5 sm:pt-24 sm:pb-8 md:pb-10 max-w-[2000px] mx-auto">
          <div className="flex flex-col gap-1.5 sm:gap-2.5 max-w-4xl">
            <span
              className="text-[10px] sm:text-xs font-bold tracking-[0.28em] uppercase drop-shadow-md transition-colors duration-700"
              style={{ color: accentColor }}
            >
              {type === "collection" ? "Collection" : "Franchise"}
            </span>

            <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tighter text-white drop-shadow-xl leading-tight">
              {franchiseName}
            </h1>

            {heroMeta.overview && (
              <p className="text-xs sm:text-sm md:text-base text-zinc-300/90 max-w-3xl leading-relaxed mt-0.5 drop-shadow-md line-clamp-3 sm:line-clamp-none">
                {heroMeta.overview}
              </p>
            )}

            <div className="mt-2 sm:mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm">
              <span className="font-bold text-zinc-200 uppercase tracking-wider whitespace-nowrap">
                {results.length}
                {hasNextPage ? "+" : ""} {countNoun}
              </span>

              {yearSpan && (
                <>
                  <span className="text-zinc-600" aria-hidden="true">
                    •
                  </span>
                  <span className="font-medium text-zinc-400 tabular-nums whitespace-nowrap inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    {yearSpan}
                  </span>
                </>
              )}

              {user && results.length > 0 && (
                <>
                  <span className="text-zinc-600" aria-hidden="true">
                    •
                  </span>
                  <span
                    className="font-bold tabular-nums whitespace-nowrap inline-flex items-center gap-1.5 transition-colors duration-500"
                    style={{ color: accentColor }}
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    {watchedCount}/{results.length} Watched
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section Header + Timeline / Cards Toggle */}
      <div className="px-4 sm:px-8 md:px-16 max-w-[2000px] mx-auto mt-4 sm:mt-8 md:mt-10">
        <div className="flex items-center justify-between gap-2 sm:gap-4 mb-4 md:mb-4">
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <div
              className="h-6 sm:h-8 w-1 sm:w-1.5 rounded-full shrink-0 transition-colors duration-500 shadow-[0_0_15px_rgba(255,255,255,0.1)]"
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 0 15px ${withAlpha(accentColor, 0.55)}`,
              }}
            />
            <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight truncate">
              Timeline Order
            </h2>
          </div>

          {/* Compact View Toggle */}
          <div
            role="tablist"
            aria-label="Collection view mode"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-tl-lg rounded-br-lg rounded-tr-[3px] rounded-bl-[3px] bg-zinc-900/85 border border-white/10 backdrop-blur-md shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "timeline"}
              onClick={() => handleViewModeChange("timeline")}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-tl-md rounded-br-md rounded-tr-[2px] rounded-bl-[2px] text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
                viewMode === "timeline"
                  ? "border"
                  : "text-zinc-400 hover:text-white border border-transparent"
              }`}
              style={
                viewMode === "timeline"
                  ? {
                      backgroundColor: withAlpha(accentColor, 0.16),
                      borderColor: withAlpha(accentColor, 0.45),
                      color: accentColor,
                    }
                  : undefined
              }
            >
              <GitCommitHorizontal className="w-3.5 h-3.5" />
              <span>Timeline</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "cards"}
              onClick={() => handleViewModeChange("cards")}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-tl-md rounded-br-md rounded-tr-[2px] rounded-bl-[2px] text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
                viewMode === "cards"
                  ? "border"
                  : "text-zinc-400 hover:text-white border border-transparent"
              }`}
              style={
                viewMode === "cards"
                  ? {
                      backgroundColor: withAlpha(accentColor, 0.16),
                      borderColor: withAlpha(accentColor, 0.45),
                      color: accentColor,
                    }
                  : undefined
              }
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════
             TIMELINE VIEW
            ═══════════════════════════════════════════════════ */}
        {viewMode === "timeline" ? (
          <>
            {/* Desktop Horizontal Projector Timeline */}
            <div className="hidden md:block relative w-full h-[min(560px,calc(100dvh-230px))] min-h-[490px] overflow-hidden">
              <div
                ref={scrollContainerRef}
                onMouseDown={handleTimelineMouseDown}
                onMouseMove={handleTimelineMouseMove}
                onMouseUp={stopTimelineDragging}
                onMouseLeave={stopTimelineDragging}
                onClickCapture={handleTimelineClickCapture}
                onDragStart={(e) => e.preventDefault()}
                className={`flex h-full w-full items-center overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden touch-pan-x ${
                  isDragging
                    ? "snap-none cursor-grabbing select-none"
                    : "snap-x snap-mandatory cursor-grab"
                }`}
                style={{ scrollBehavior: "auto" }}
              >
                <div className="relative flex h-full items-center px-6 sm:px-[50px]">
                  <ProjectorBeamTrack accentColor={accentColor} />
                  <ProjectorStartLens accentColor={accentColor} />

                  {results.map((item, index) => {
                    const date = item.release_date || item.first_air_date || "";
                    const year = date.slice(0, 4);
                    const isTop = index % 2 === 0;
                    const key = itemKey(item);
                    const isWatched = !!watchedMap[key];
                    const isToggling = togglingIds.has(key);

                    return (
                      <motion.div
                        key={key}
                        className="group relative flex h-full flex-none snap-center items-center justify-center w-[164px] lg:w-[184px]"
                        initial={{ opacity: 0, y: isTop ? -16 : 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.35, ease: "easeOut", delay: Math.min(index * 0.025, 0.2) }}
                      >
                        <SpotlightCone isTop={isTop} isWatched={isWatched} accentColor={accentColor} />

                        {isWatched && (
                          <motion.div
                            className="absolute left-0 right-0 z-[1] pointer-events-none"
                            style={{ top: "calc(50% - 1.25px)", height: 2.5 }}
                            initial={{ opacity: 0, scaleX: 0.3 }}
                            animate={{ opacity: 1, scaleX: 1 }}
                            transition={{ type: "spring", stiffness: 120, damping: 18 }}
                          >
                            <div
                              className="absolute inset-0 rounded-full"
                              style={{
                                background: `linear-gradient(to right, ${withAlpha(
                                  accentColor,
                                  0.85
                                )}, ${accentColor}, ${withAlpha(accentColor, 0.85)})`,
                                boxShadow: `0 0 8px ${withAlpha(accentColor, 0.85)}`,
                              }}
                            />
                            <motion.div
                              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/90 to-transparent"
                              animate={{ x: ["-100%", "200%"] }}
                              transition={{ duration: 2.2, repeat: Infinity, ease: "linear", delay: index * 0.12 }}
                            />
                          </motion.div>
                        )}

                        <CameraApertureNode isWatched={isWatched} accentColor={accentColor} />

                        <div
                          className={`absolute left-1/2 -translate-x-1/2 w-px transition-all duration-300 ${
                            isWatched ? "" : "bg-zinc-700 group-hover:bg-zinc-400"
                          }`}
                          style={{
                            ...(isTop ? { bottom: "50%", height: 24 } : { top: "50%", height: 24 }),
                            ...(isWatched
                              ? {
                                  backgroundColor: accentColor,
                                  boxShadow: `0 0 8px ${withAlpha(accentColor, 0.7)}`,
                                }
                              : {}),
                          }}
                        />

                        <div
                          className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-black tracking-tight transition-colors sm:text-sm ${
                            isWatched ? "font-extrabold drop-shadow-sm" : "text-zinc-600 group-hover:text-zinc-400"
                          }`}
                          style={{
                            ...(isTop ? { top: "calc(50% + 16px)" } : { bottom: "calc(50% + 16px)" }),
                            ...(isWatched ? { color: accentColor } : {}),
                          }}
                        >
                          {year}
                        </div>

                        <div
                          onClick={() => router.push(`/title/${item.media_type}/${item.id}`)}
                          className={`group/card absolute left-1/2 -translate-x-1/2 cursor-pointer overflow-hidden rounded-xl border bg-zinc-900 transition-all duration-300 hover:scale-105 w-[114px] lg:w-[126px] ${
                            isWatched ? "opacity-95" : "border-white/5 hover:border-white/25"
                          }`}
                          style={{
                            ...(isTop ? { bottom: "calc(50% + 34px)" } : { top: "calc(50% + 34px)" }),
                            ...(isWatched
                              ? {
                                  borderColor: withAlpha(accentColor, 0.6),
                                  boxShadow: `0 0 35px ${withAlpha(accentColor, 0.3)}`,
                                }
                              : {}),
                          }}
                        >
                          <div className="relative w-full overflow-hidden" style={{ aspectRatio: "2/3" }}>
                            <img
                              src={`https://image.tmdb.org/t/p/w342${item.poster_path}`}
                              alt={item.title || item.name}
                              draggable={false}
                              className={`w-full h-full object-cover transition-all duration-300 ${
                                isWatched ? "brightness-90 saturate-85" : ""
                              }`}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                            {isWatched && (
                              <motion.div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                  background: `linear-gradient(to top, ${withAlpha(
                                    accentColor,
                                    0.2
                                  )}, ${withAlpha(accentColor, 0.08)}, transparent)`,
                                }}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.3 }}
                              />
                            )}
                            <div
                              className="absolute left-1.5 top-1.5 rounded bg-black/70 backdrop-blur-xs px-1.5 py-0.5 text-[7px] font-black uppercase tracking-widest border"
                              style={{
                                color: accentColor,
                                borderColor: withAlpha(accentColor, 0.35),
                              }}
                            >
                              {item.media_type === "movie" ? "Movie" : "Series"}
                            </div>
                            {user && (
                              <div className="absolute right-1.5 top-1.5 z-10">
                                <WatchedBadgeButton
                                  isWatched={isWatched}
                                  isToggling={isToggling}
                                  accentColor={accentColor}
                                  onClick={(e) => handleToggleWatched(e, item)}
                                />
                              </div>
                            )}
                            {item.vote_average ? (
                              <div className="absolute bottom-1.5 right-1.5 flex items-center gap-0.5 rounded bg-black/60 px-1.5 py-0.5 text-[8px] font-bold text-white">
                                ★ {item.vote_average.toFixed(1)}
                              </div>
                            ) : null}
                          </div>
                          <div className="bg-zinc-900/90 px-2 py-1.5">
                            <p
                              className="line-clamp-2 text-[10px] font-bold leading-tight transition-colors text-white"
                              style={isWatched ? { color: withAlpha(accentColor, 0.95) } : undefined}
                            >
                              {item.title || item.name}
                            </p>
                            <p
                              className="mt-0.5 text-[9px] font-semibold"
                              style={{
                                color: isWatched ? accentColor : withAlpha(accentColor, 0.78),
                              }}
                            >
                              {isWatched ? "Watched" : year}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}

                  {loadingMore && (
                    <div className="flex-none flex items-center justify-center" style={{ width: 80, height: "100%" }}>
                      <div
                        className="w-5 h-5 border-2 border-zinc-800 rounded-full animate-spin"
                        style={{
                          borderTopColor: accentColor,
                          boxShadow: `0 0 10px ${withAlpha(accentColor, 0.4)}`,
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile Vertical Alternating Timeline */}
            <div className="block md:hidden relative pt-2 pb-4">
              <MobileProjectorStartLens accentColor={accentColor} />

              <div className="relative space-y-5">
                <MobileProjectorBeamTrack accentColor={accentColor} />

                {results.map((item, index) => {
                  const date = item.release_date || item.first_air_date || "";
                  const year = date.slice(0, 4);
                  const isLeft = index % 2 === 0;
                  const key = itemKey(item);
                  const isWatched = !!watchedMap[key];
                  const isToggling = togglingIds.has(key);
                  const title = item.title || item.name || "Untitled";

                  return (
                    <motion.div
                      key={`mobile-${key}`}
                      className={`group relative flex items-center ${isLeft ? "justify-start" : "justify-end"}`}
                      initial={{ opacity: 0, x: isLeft ? -18 : 18 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                    >
                      <MobileSpotlightCone isLeft={isLeft} isWatched={isWatched} accentColor={accentColor} />

                      {/* Volumetric Vertical Beam Segment when watched */}
                      {isWatched && (
                        <motion.div
                          className="absolute -top-2.5 -bottom-2.5 left-1/2 -translate-x-1/2 z-[1] pointer-events-none overflow-hidden"
                          style={{ width: 2.5 }}
                          initial={{ opacity: 0, scaleY: 0.3 }}
                          animate={{ opacity: 1, scaleY: 1 }}
                          transition={{ type: "spring", stiffness: 120, damping: 18 }}
                        >
                          <div
                            className="absolute inset-0 rounded-full"
                            style={{
                              background: `linear-gradient(to bottom, ${withAlpha(
                                accentColor,
                                0.85
                              )}, ${accentColor}, ${withAlpha(accentColor, 0.85)})`,
                              boxShadow: `0 0 8px ${withAlpha(accentColor, 0.85)}`,
                            }}
                          />
                          <motion.div
                            className="absolute inset-0 bg-gradient-to-b from-transparent via-white/90 to-transparent"
                            animate={{ y: ["-100%", "200%"] }}
                            transition={{ duration: 2.2, repeat: Infinity, ease: "linear", delay: index * 0.12 }}
                          />
                        </motion.div>
                      )}

                      {/* Horizontal Stem Connector */}
                      <div
                        className={`absolute top-1/2 -translate-y-1/2 h-px transition-all duration-300 ${
                          isWatched ? "" : "bg-zinc-700 group-hover:bg-zinc-400"
                        }`}
                        style={{
                          ...(isLeft
                            ? { left: "calc(50% - 24px)", right: "50%" }
                            : { left: "50%", right: "calc(50% - 24px)" }),
                          ...(isWatched
                            ? {
                                backgroundColor: accentColor,
                                boxShadow: `0 0 8px ${withAlpha(accentColor, 0.7)}`,
                              }
                            : {}),
                        }}
                      />

                      {/* Center Year Node */}
                      <motion.div
                        className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full border text-[8px] font-black transition-all duration-300 ${
                          isWatched ? "" : "border-zinc-700 bg-[#050505] text-zinc-400"
                        }`}
                        style={
                          isWatched
                            ? {
                                borderColor: accentColor,
                                backgroundColor: withAlpha(accentColor, 0.22),
                                color: accentColor,
                                boxShadow: `0 0 18px ${withAlpha(accentColor, 0.85)}`,
                              }
                            : undefined
                        }
                        animate={isWatched ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                        transition={{ duration: 0.3 }}
                      >
                        {year || "•"}
                        {isWatched && (
                          <motion.div
                            className="absolute inset-0 rounded-full border"
                            style={{ borderColor: accentColor }}
                            animate={{ scale: [1, 1.45], opacity: [0.8, 0] }}
                            transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                          />
                        )}
                      </motion.div>

                      {/* Vertical Poster Card */}
                      <div className={`relative z-[3] w-[calc(50%-24px)] flex ${isLeft ? "justify-end" : "justify-start"}`}>
                        <div
                          onClick={() => router.push(`/title/${item.media_type}/${item.id}`)}
                          className={`group relative w-full max-w-[136px] overflow-hidden rounded-xl border cursor-pointer transition-all active:scale-[0.97] ${
                            isWatched ? "bg-zinc-900" : "border-white/10 bg-zinc-900/90"
                          }`}
                          style={
                            isWatched
                              ? {
                                  borderColor: withAlpha(accentColor, 0.6),
                                  boxShadow: `0 0 30px ${withAlpha(accentColor, 0.28)}`,
                                }
                              : undefined
                          }
                        >
                          <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-800">
                            <img
                              src={`https://image.tmdb.org/t/p/w342${item.poster_path}`}
                              alt={title}
                              className={`w-full h-full object-cover transition-all duration-300 ${
                                isWatched ? "brightness-90 saturate-85" : ""
                              }`}
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                            {user && (
                              <div className="absolute right-1.5 top-1.5 z-10">
                                <WatchedBadgeButton
                                  isWatched={isWatched}
                                  isToggling={isToggling}
                                  accentColor={accentColor}
                                  onClick={(e) => handleToggleWatched(e, item)}
                                />
                              </div>
                            )}
                          </div>

                          <div className="px-2 py-1.5 bg-zinc-900/95">
                            <h3
                              className="line-clamp-2 text-[11px] font-bold leading-snug text-white"
                              style={isWatched ? { color: withAlpha(accentColor, 0.95) } : undefined}
                            >
                              {title}
                            </h3>
                            {(isWatched || year) && (
                              <p
                                className="mt-0.5 text-[9px] font-semibold"
                                style={{
                                  color: isWatched ? accentColor : withAlpha(accentColor, 0.78),
                                }}
                              >
                                {isWatched ? "Watched" : year}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {hasNextPage && (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={() => fetchNextPage()}
                    disabled={loadingMore}
                    className="px-5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold text-white transition-all cursor-pointer disabled:opacity-50"
                  >
                    {loadingMore ? "Loading..." : "Load More"}
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          /* ═══════════════════════════════════════════════════
               CARDS GRID VIEW (matching /collection/[id])
             ═══════════════════════════════════════════════════ */
          <div>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3 sm:gap-4 md:gap-6">
              {results.map((item, index) => {
                const key = itemKey(item);
                const isWatched = !!watchedMap[key];
                const isToggling = togglingIds.has(key);
                const year = (item.release_date || item.first_air_date || "").slice(0, 4);
                const title = item.title || item.name || "Untitled";

                return (
                  <Link
                    href={`/title/${item.media_type}/${item.id}`}
                    key={key}
                    className="group relative flex flex-col gap-2"
                  >
                    <div
                      className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-black border-[1.5px] flex items-center justify-center font-black text-[10px] z-10 shadow-lg transition-colors duration-500"
                      style={{
                        borderColor: accentColor,
                        color: accentColor,
                        boxShadow: `0 0 10px ${withAlpha(accentColor, isWatched ? 0.55 : 0.25)}`,
                      }}
                    >
                      {index + 1}
                    </div>

                    <div
                      className={`relative aspect-[2/3] rounded-xl overflow-hidden bg-zinc-900 border transition-all shadow-lg group-hover:shadow-xl ${
                        isWatched ? "" : "border-white/5 group-hover:border-white/20"
                      }`}
                      style={
                        isWatched
                          ? {
                              borderColor: withAlpha(accentColor, 0.55),
                              boxShadow: `0 0 24px ${withAlpha(accentColor, 0.22)}`,
                            }
                          : undefined
                      }
                    >
                      {item.poster_path ? (
                        <img
                          src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                          alt={title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-zinc-600 gap-2 p-4 text-center">
                          <span className="font-bold text-sm">{title}</span>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                      {user && (
                        <div className="absolute top-2 right-2 z-10">
                          <WatchedBadgeButton
                            isWatched={isWatched}
                            isToggling={isToggling}
                            accentColor={accentColor}
                            onClick={(e) => handleToggleWatched(e, item)}
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col px-1">
                      <h3
                        className="font-bold text-sm sm:text-base transition-colors truncate text-zinc-100 group-hover:text-white"
                        style={isWatched ? { color: withAlpha(accentColor, 0.95) } : undefined}
                      >
                        {title}
                      </h3>
                      <div className="flex items-center justify-between mt-1">
                        <div className="flex items-center gap-1.5 text-zinc-500">
                          <Calendar className="w-3 h-3" />
                          <span className="text-[10px] font-semibold">{year || "TBA"}</span>
                        </div>
                        {item.vote_average && item.vote_average > 0 ? (
                          <div
                            className="flex items-center gap-1 transition-colors duration-500"
                            style={{ color: accentColor }}
                          >
                            <Star className="w-3 h-3 fill-current" />
                            <span className="text-[10px] font-bold">{item.vote_average.toFixed(1)}</span>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {hasNextPage && (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={() => fetchNextPage()}
                  disabled={loadingMore}
                  className="px-6 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-sm font-bold text-white transition-all cursor-pointer disabled:opacity-50"
                >
                  {loadingMore ? "Loading..." : "Load More"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
