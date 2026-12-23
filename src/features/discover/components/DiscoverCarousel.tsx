"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const carouselScrollCache = new Map<string, number>();

interface DiscoverCarouselProps {
  title: React.ReactNode;
  children: React.ReactNode;
  trackClassName?: string;
  headerClassName?: string;
  storageKey?: string;
}

export function DiscoverCarousel({
  title,
  children,
  trackClassName,
  headerClassName = "mb-4",
  storageKey,
}: DiscoverCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastScrollLeftRef = useRef(0);
  const hasRestoredRef = useRef(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    hasDragged: false,
  });

  const updateScrollBounds = () => {
    const el = scrollRef.current;
    if (!el) return;
    lastScrollLeftRef.current = el.scrollLeft;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useLayoutEffect(() => {
    if (!storageKey || hasRestoredRef.current) return;
    const el = scrollRef.current;
    if (!el) return;

    const saved = carouselScrollCache.get(storageKey);
    if (!saved || saved <= 0) {
      hasRestoredRef.current = true;
      return;
    }

    if (el.scrollWidth > el.clientWidth) {
      el.scrollLeft = saved;
      lastScrollLeftRef.current = saved;
      hasRestoredRef.current = true;
      updateScrollBounds();
    }
  }, [children, storageKey]);

  useEffect(() => {
    if (!storageKey) return;
    return () => {
      carouselScrollCache.set(storageKey, lastScrollLeftRef.current);
    };
  }, [storageKey]);

  useEffect(() => {
    updateScrollBounds();
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateScrollBounds);
    observer.observe(el);
    window.addEventListener("resize", updateScrollBounds);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScrollBounds);
    };
  }, [children]);

  const scroll = (dir: "left" | "right") => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const amount = clientWidth * 0.75;
      scrollRef.current.scrollTo({
        left: scrollLeft + (dir === "left" ? -amount : amount),
        behavior: "smooth",
      });
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !scrollRef.current) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.pageX,
      scrollLeft: scrollRef.current.scrollLeft,
      hasDragged: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDown || !scrollRef.current) return;
    const delta = e.pageX - dragStateRef.current.startX;
    if (Math.abs(delta) > 5) {
      if (!dragStateRef.current.hasDragged) {
        dragStateRef.current.hasDragged = true;
        setIsDragging(true);
      }
      e.preventDefault();
      scrollRef.current.scrollLeft = dragStateRef.current.scrollLeft - delta;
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

  const baseTrackClass =
    trackClassName ||
    "flex items-center gap-3 sm:gap-4 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pt-3 pb-4";

  return (
    <div className="relative">
      <div className={`flex items-center justify-between ${headerClassName}`}>
        {title}
      </div>
      <div className="relative group/carousel">
        {canScrollLeft && (
          <div className="hidden sm:flex items-center absolute inset-y-0 left-0 z-20 pointer-events-none opacity-0 group-hover/carousel:opacity-100 transition-opacity duration-200">
            <div className="absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-[#050505] via-[#050505]/70 to-transparent" />
            <button
              type="button"
              onClick={() => scroll("left")}
              aria-label="Scroll left"
              className="pointer-events-auto relative ml-1 w-9 h-9 rounded-full bg-zinc-900/90 hover:bg-zinc-800 backdrop-blur-md border border-white/15 hover:border-[#2dd4bf]/60 text-white hover:text-[#2dd4bf] shadow-[0_4px_20px_rgba(0,0,0,0.65)] flex items-center justify-center active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          </div>
        )}

        <div
          ref={scrollRef}
          onScroll={updateScrollBounds}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={stopDragging}
          onMouseLeave={stopDragging}
          onClickCapture={handleClickCapture}
          onDragStart={(e) => e.preventDefault()}
          className={`${baseTrackClass} ${
            isDragging ? "snap-none cursor-grabbing select-none" : "snap-x snap-mandatory sm:cursor-grab"
          }`}
        >
          {children}
        </div>

        {canScrollRight && (
          <div className="hidden sm:flex items-center justify-end absolute inset-y-0 right-0 z-20 pointer-events-none opacity-0 group-hover/carousel:opacity-100 transition-opacity duration-200">
            <div className="absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-[#050505] via-[#050505]/70 to-transparent" />
            <button
              type="button"
              onClick={() => scroll("right")}
              aria-label="Scroll right"
              className="pointer-events-auto relative mr-1 w-9 h-9 rounded-full bg-zinc-900/90 hover:bg-zinc-800 backdrop-blur-md border border-white/15 hover:border-[#2dd4bf]/60 text-white hover:text-[#2dd4bf] shadow-[0_4px_20px_rgba(0,0,0,0.65)] flex items-center justify-center active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
