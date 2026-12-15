"use client";

import React from "react";
import Link from "next/link";
import { ListVideo, Film } from "lucide-react";

interface FolderListCardProps {
  href: string;
  title: string;
  subtitle: string;
  count: number;
  posters: string[];
  isLoading?: boolean;
  actionSlot?: React.ReactNode;
}

const FOLDER_PATH =
  "M 1 13 Q 1 1 13 1 L 90 1 C 106 1 112 22 128 22 L 227 22 Q 239 22 239 34 L 239 157 Q 239 169 227 169 L 13 169 Q 1 169 1 157 Z";

export function FolderListCard({
  href,
  title,
  subtitle,
  count,
  posters,
  isLoading = false,
  actionSlot,
}: FolderListCardProps) {
  const frontPosters = [posters[0], posters[1]];
  const peekLeft = posters[2];
  const peekRight = posters[3];

  return (
    <div className="group relative flex flex-col w-full">
      {/* Folder Visual Wrapper (pt-6 gives full headroom for hover/press lift & tilt) */}
      <div className="relative pt-6">
        {/* Peeking Cards Behind the Translucent Folder */}
        {!isLoading && (peekLeft || peekRight) && (
          <div className="pointer-events-none absolute inset-x-0 top-2 z-0 h-16">
            {peekLeft && (
              <div className="absolute left-[33%] top-1 w-[31%] aspect-[4/3] rounded-lg overflow-hidden border border-white/15 bg-zinc-900 shadow-lg -rotate-4 origin-bottom transition-all duration-300 group-hover:-translate-y-2.5 group-hover:-rotate-10 group-hover:scale-105 group-active:-translate-y-2.5 group-active:-rotate-10 group-active:scale-105">
                <img
                  src={peekLeft}
                  alt=""
                  className="w-full h-full object-cover brightness-90"
                  loading="lazy"
                />
              </div>
            )}
            {peekRight && (
              <div className="absolute right-1.5 top-1.5 w-[31%] aspect-[4/3] rounded-lg overflow-hidden border border-white/15 bg-zinc-900 shadow-lg rotate-4 origin-bottom transition-all duration-300 group-hover:-translate-y-2.5 group-hover:rotate-10 group-hover:scale-105 group-active:-translate-y-2.5 group-active:rotate-10 group-active:scale-105">
                <img
                  src={peekRight}
                  alt=""
                  className="w-full h-full object-cover brightness-90"
                  loading="lazy"
                />
              </div>
            )}
          </div>
        )}

        {/* Main Folder Container */}
        <div className="relative z-10 transition-transform duration-300 group-hover:-translate-y-0.5 group-active:scale-[0.98]">
          {/* Continuous S-Curve Folder Silhouette (Clean Dark Black) */}
          <svg
            viewBox="0 0 240 170"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full z-10 drop-shadow-[0_10px_24px_rgba(0,0,0,0.75)]"
            aria-hidden="true"
          >
            <path
              d={FOLDER_PATH}
              fill="rgba(16, 16, 20, 0.88)"
              stroke="rgba(255, 255, 255, 0.18)"
              strokeWidth="1.2"
              vectorEffect="non-scaling-stroke"
              className="transition-colors duration-300 group-hover:stroke-white/40 group-active:stroke-white/40"
            />
          </svg>

          {/* Tab Label & Optional Top-Right Action */}
          <div className="relative z-20 flex items-center justify-between px-3 pt-1.5 pb-1">
            <div className="flex items-center gap-1.5 pointer-events-none">
              <ListVideo className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
              <span className="text-[11px] font-bold text-zinc-100 leading-none tabular-nums">
                {count}
              </span>
            </div>
          </div>

          {/* 3-Dot Action Slot (Top-Right inside Folder Body) */}
          {actionSlot && (
            <div className="absolute top-7 right-2.5 z-30">{actionSlot}</div>
          )}

          {/* 2-Poster Grid Inside Folder Body */}
          <Link
            href={href}
            className="relative z-20 block px-1.5 pb-1.5 pt-1"
            aria-label={`View ${title}`}
          >
            <div className="grid grid-cols-2 gap-1.5">
              {frontPosters.map((poster, idx) => (
                <div
                  key={idx}
                  className="aspect-[3/4] w-full rounded-xl overflow-hidden bg-zinc-900/90 relative"
                >
                  {isLoading ? (
                    <div className="w-full h-full bg-zinc-800/80 animate-pulse" />
                  ) : poster ? (
                    <img
                      src={poster}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-900/90 to-zinc-950/90">
                      <Film className="w-5 h-5 text-zinc-700" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Link>
        </div>
      </div>

      {/* Title & Subtitle Below Folder (Full Card Width) */}
      <div className="mt-2 px-0.5">
        <Link href={href} className="block min-w-0">
          <h3 className="text-white font-bold text-[13px] sm:text-base truncate leading-snug group-hover:text-[#2dd4bf] transition-colors">
            {title}
          </h3>
          <p className="text-zinc-400 text-[11px] sm:text-xs truncate mt-0.5">
            {subtitle}
          </p>
        </Link>
      </div>
    </div>
  );
}
