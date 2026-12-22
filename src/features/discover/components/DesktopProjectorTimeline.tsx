"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Clock } from "lucide-react";
import {
  FocusRequest,
  FranchiseTimelineItem,
  getTodayIsoDate,
  isUpcomingItem,
  itemKey,
  withAlpha,
} from "../utils/franchiseTimeline";
import { WatchedBadgeButton } from "./WatchedBadgeButton";

const timelineScrollCache = new Map<string, number>();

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

interface DesktopProjectorTimelineProps {
  scrollCacheKey: string;
  today?: string;
  results: FranchiseTimelineItem[];
  accentColor: string;
  isSignedIn: boolean;
  watchedMap: Record<string, boolean>;
  togglingIds: Set<string>;
  onToggleWatched: (e: React.MouseEvent, item: FranchiseTimelineItem) => void;
  hasNextPage?: boolean;
  isFetching: boolean;
  loadingMore: boolean;
  onFetchNextPage: () => void;
  focusRequest?: FocusRequest | null;
  highlightedKey?: string | null;
}

export function DesktopProjectorTimeline({
  scrollCacheKey,
  today = getTodayIsoDate(),
  results,
  accentColor,
  isSignedIn,
  watchedMap,
  togglingIds,
  onToggleWatched,
  hasNextPage,
  isFetching,
  loadingMore,
  onFetchNextPage,
  focusRequest,
  highlightedKey,
}: DesktopProjectorTimelineProps) {
  const router = useRouter();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lastScrollLeftRef = useRef(0);
  const hasRestoredScrollRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasDragged: false,
  });

  // Restore saved horizontal scrollLeft before paint once items are ready
  useLayoutEffect(() => {
    if (results.length === 0 || hasRestoredScrollRef.current) return;
    const el = scrollContainerRef.current;
    if (!el) return;

    const saved = timelineScrollCache.get(scrollCacheKey);
    if (saved && saved > 0) {
      el.scrollLeft = saved;
      lastScrollLeftRef.current = saved;
    }
    hasRestoredScrollRef.current = true;
  }, [results.length, scrollCacheKey]);

  // Wheel vertical-to-horizontal pan when timeline has room in that direction
  useEffect(() => {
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
  }, []);

  // Track scrollLeft, trigger infinite scroll, and save scrollLeft on unmount
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const onScroll = () => {
      lastScrollLeftRef.current = el.scrollLeft;
      const nearEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 400;
      if (nearEnd && hasNextPage && !isFetching) {
        onFetchNextPage();
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      timelineScrollCache.set(scrollCacheKey, lastScrollLeftRef.current);
    };
  }, [hasNextPage, isFetching, onFetchNextPage, scrollCacheKey]);

  // Smooth horizontal jump to Next Up item
  useEffect(() => {
    if (!focusRequest) return;
    const timer = window.setTimeout(() => {
      const container = scrollContainerRef.current;
      if (!container) return;
      const target = container.querySelector<HTMLElement>(
        `[data-timeline-key="${CSS.escape(focusRequest.key)}"]`
      );
      if (!target) return;

      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const targetCenterLeft =
        container.scrollLeft +
        (targetRect.left - containerRect.left) +
        targetRect.width / 2 -
        containerRect.width / 2;

      container.scrollTo({
        left: Math.max(0, targetCenterLeft),
        behavior: "smooth",
      });
      container.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 50);

    return () => window.clearTimeout(timer);
  }, [focusRequest]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !scrollContainerRef.current) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.pageX,
      scrollLeft: scrollContainerRef.current.scrollLeft,
      hasDragged: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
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

  const stopDragging = () => {
    dragStateRef.current.isDown = false;
    setIsDragging(false);
    setTimeout(() => {
      dragStateRef.current.hasDragged = false;
    }, 0);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragStateRef.current.hasDragged) {
      e.preventDefault();
      e.stopPropagation();
      dragStateRef.current.hasDragged = false;
    }
  };

  return (
    <div className="hidden md:block relative w-full h-[min(560px,calc(100dvh-230px))] min-h-[490px] overflow-hidden">
      <div
        ref={scrollContainerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDragging}
        onMouseLeave={stopDragging}
        onClickCapture={handleClickCapture}
        onDragStart={(e) => e.preventDefault()}
        className={`flex h-full w-full items-center overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden touch-pan-x ${
          isDragging ? "snap-none cursor-grabbing select-none" : "snap-x snap-proximity cursor-grab"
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
            const isUpcoming = isUpcomingItem(item, today);
            const isWatched = !isUpcoming && !!watchedMap[key];
            const isToggling = togglingIds.has(key);
            const isHighlighted = highlightedKey === key;

            return (
              <motion.div
                key={key}
                data-timeline-key={key}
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
                    <div className="absolute inset-0 overflow-hidden rounded-full">
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/90 to-transparent"
                        animate={{ x: ["-100%", "200%"] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: "linear", delay: index * 0.12 }}
                      />
                    </div>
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
                  {year || "TBA"}
                </div>

                <div
                  onClick={() => router.push(`/title/${item.media_type}/${item.id}`)}
                  className={`group/card absolute left-1/2 -translate-x-1/2 cursor-pointer overflow-hidden rounded-xl border bg-zinc-900 transition-all duration-300 hover:scale-105 w-[114px] lg:w-[126px] ${
                    isHighlighted
                      ? "scale-105 ring-2"
                      : isWatched
                        ? "opacity-95"
                        : "border-white/5 hover:border-white/25"
                  }`}
                  style={{
                    ...(isTop ? { bottom: "calc(50% + 34px)" } : { top: "calc(50% + 34px)" }),
                    ...(isHighlighted
                      ? {
                          borderColor: accentColor,
                          boxShadow: `0 0 36px ${withAlpha(accentColor, 0.65)}`,
                          outlineColor: accentColor,
                        }
                      : isWatched
                        ? {
                            borderColor: withAlpha(accentColor, 0.6),
                            boxShadow: `0 0 35px ${withAlpha(accentColor, 0.3)}`,
                          }
                        : {}),
                  }}
                >
                  <div className="relative w-full overflow-hidden" style={{ aspectRatio: "2/3" }}>
                    {item.poster_path ? (
                      <img
                        src={`https://image.tmdb.org/t/p/w342${item.poster_path}`}
                        alt={item.title || item.name}
                        draggable={false}
                        className={`w-full h-full object-cover transition-all duration-300 ${
                          isWatched ? "brightness-90 saturate-85" : isUpcoming ? "opacity-85" : ""
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-zinc-800/80 via-zinc-900 to-black flex flex-col items-center justify-center p-3 text-center">
                        <Clock className="w-5 h-5 mb-1.5 opacity-70" style={{ color: accentColor }} />
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                          {year || "TBA"}
                        </span>
                      </div>
                    )}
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
                    {isUpcoming ? (
                      <div
                        title="Upcoming release"
                        className="absolute right-1.5 top-1.5 z-10 w-6 h-6 rounded-full bg-black/70 backdrop-blur-xs border flex items-center justify-center"
                        style={{
                          borderColor: withAlpha(accentColor, 0.45),
                          color: accentColor,
                        }}
                      >
                        <Clock className="w-3 h-3" />
                      </div>
                    ) : isSignedIn ? (
                      <div className="absolute right-1.5 top-1.5 z-10">
                        <WatchedBadgeButton
                          isWatched={isWatched}
                          isToggling={isToggling}
                          accentColor={accentColor}
                          onClick={(e) => onToggleWatched(e, item)}
                        />
                      </div>
                    ) : null}
                    {!isUpcoming && item.vote_average ? (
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
                        color: isWatched || isUpcoming ? accentColor : withAlpha(accentColor, 0.78),
                      }}
                    >
                      {isUpcoming ? (year ? `Upcoming · ${year}` : "Announced") : isWatched ? "Watched" : year}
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
  );
}
