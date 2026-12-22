"use client";

import { useEffect, useRef } from "react";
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

interface MobileProjectorTimelineProps {
  today?: string;
  results: FranchiseTimelineItem[];
  accentColor: string;
  isSignedIn: boolean;
  watchedMap: Record<string, boolean>;
  togglingIds: Set<string>;
  onToggleWatched: (e: React.MouseEvent, item: FranchiseTimelineItem) => void;
  hasNextPage?: boolean;
  loadingMore: boolean;
  onFetchNextPage: () => void;
  focusRequest?: FocusRequest | null;
  highlightedKey?: string | null;
}

export function MobileProjectorTimeline({
  today = getTodayIsoDate(),
  results,
  accentColor,
  isSignedIn,
  watchedMap,
  togglingIds,
  onToggleWatched,
  hasNextPage,
  loadingMore,
  onFetchNextPage,
  focusRequest,
  highlightedKey,
}: MobileProjectorTimelineProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!focusRequest) return;
    const timer = window.setTimeout(() => {
      const container = containerRef.current;
      if (!container) return;
      const target = container.querySelector<HTMLElement>(
        `[data-timeline-key="${CSS.escape(focusRequest.key)}"]`
      );
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [focusRequest]);

  return (
    <div ref={containerRef} className="block md:hidden relative pt-2 pb-4">
      <MobileProjectorStartLens accentColor={accentColor} />

      <div className="relative space-y-5">
        <MobileProjectorBeamTrack accentColor={accentColor} />

        {results.map((item, index) => {
          const date = item.release_date || item.first_air_date || "";
          const year = date.slice(0, 4);
          const isLeft = index % 2 === 0;
          const key = itemKey(item);
          const isUpcoming = isUpcomingItem(item, today);
          const isWatched = !isUpcoming && !!watchedMap[key];
          const isToggling = togglingIds.has(key);
          const isHighlighted = highlightedKey === key;
          const title = item.title || item.name || "Untitled";

          return (
            <motion.div
              key={`mobile-${key}`}
              data-timeline-key={key}
              className={`group relative flex items-center ${isLeft ? "justify-start" : "justify-end"}`}
              initial={{ opacity: 0, x: isLeft ? -18 : 18 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              <MobileSpotlightCone isLeft={isLeft} isWatched={isWatched} accentColor={accentColor} />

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
                {year || "TBA"}
                {isWatched && (
                  <motion.div
                    className="absolute inset-0 rounded-full border"
                    style={{ borderColor: accentColor }}
                    animate={{ scale: [1, 1.45], opacity: [0.8, 0] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                  />
                )}
              </motion.div>

              <div className={`relative z-[3] w-[calc(50%-24px)] flex ${isLeft ? "justify-end" : "justify-start"}`}>
                <div
                  onClick={() => router.push(`/title/${item.media_type}/${item.id}`)}
                  className={`group relative w-full max-w-[136px] overflow-hidden rounded-xl border cursor-pointer transition-all active:scale-[0.97] ${
                    isHighlighted
                      ? "bg-zinc-900 scale-[1.03]"
                      : isWatched
                        ? "bg-zinc-900"
                        : "border-white/10 bg-zinc-900/90"
                  }`}
                  style={
                    isHighlighted
                      ? {
                          borderColor: accentColor,
                          boxShadow: `0 0 34px ${withAlpha(accentColor, 0.65)}`,
                        }
                      : isWatched
                        ? {
                            borderColor: withAlpha(accentColor, 0.6),
                            boxShadow: `0 0 30px ${withAlpha(accentColor, 0.28)}`,
                          }
                        : undefined
                  }
                >
                  <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-800">
                    {item.poster_path ? (
                      <img
                        src={`https://image.tmdb.org/t/p/w342${item.poster_path}`}
                        alt={title}
                        className={`w-full h-full object-cover transition-all duration-300 ${
                          isWatched ? "brightness-90 saturate-85" : isUpcoming ? "opacity-85" : ""
                        }`}
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-zinc-800/80 via-zinc-900 to-black flex flex-col items-center justify-center p-3 text-center">
                        <Clock className="w-5 h-5 mb-1.5 opacity-70" style={{ color: accentColor }} />
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                          {year || "TBA"}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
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
                  </div>

                  <div className="px-2 py-1.5 bg-zinc-900/95">
                    <h3
                      className="line-clamp-2 text-[11px] font-bold leading-snug text-white"
                      style={isWatched ? { color: withAlpha(accentColor, 0.95) } : undefined}
                    >
                      {title}
                    </h3>
                    {(isUpcoming || isWatched || year) && (
                      <p
                        className="mt-0.5 text-[9px] font-semibold"
                        style={{
                          color: isWatched || isUpcoming ? accentColor : withAlpha(accentColor, 0.78),
                        }}
                      >
                        {isUpcoming ? (year ? `Upcoming · ${year}` : "Announced") : isWatched ? "Watched" : year}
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
            onClick={onFetchNextPage}
            disabled={loadingMore}
            className="px-5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold text-white transition-all cursor-pointer disabled:opacity-50"
          >
            {loadingMore ? "Loading..." : "Load More"}
          </button>
        </div>
      )}
    </div>
  );
}
