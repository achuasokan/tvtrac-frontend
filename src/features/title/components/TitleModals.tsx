"use client";

import { useRef } from "react";

interface ProviderRedirectModalProps {
  pendingRedirectLink: string | null;
  pendingProviderName: string | null;
  onClose: () => void;
}

/**
 * Confirmation dialog shown before leaving TVTrac to search for a title on an external streaming provider.
 */
export function ProviderRedirectModal({
  pendingRedirectLink,
  pendingProviderName,
  onClose,
}: ProviderRedirectModalProps) {
  if (!pendingRedirectLink) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="bg-[#0f0f0f] border border-zinc-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-zinc-800/50 flex items-center justify-center text-zinc-400">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" />
              <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-white">Leaving TVTrac</h3>
        </div>
        <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
          You are about to be redirected to search on{" "}
          <span className="text-white font-bold">{pendingProviderName}</span>.
        </p>
        <div className="flex justify-end items-center gap-2 font-bold text-[11px] tracking-widest mt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-zinc-400 hover:text-white transition-colors uppercase"
          >
            Cancel
          </button>
          <a
            href={pendingRedirectLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="px-4 py-2 text-black bg-white hover:bg-zinc-200 rounded-md transition-colors uppercase"
          >
            Continue
          </a>
        </div>
      </div>
    </div>
  );
}

interface ImageLightboxModalProps {
  isOpen: boolean;
  images: string[];
  currentIndex: number;
  setCurrentIndex: React.Dispatch<React.SetStateAction<number>>;
  title: string;
  onClose: () => void;
}

/**
 * Full-screen swipeable lightbox modal for browsing backdrop photos on a title page.
 */
export function ImageLightboxModal({
  isOpen,
  images,
  currentIndex,
  setCurrentIndex,
  title,
  onClose,
}: ImageLightboxModalProps) {
  const swipeStartX = useRef<number | null>(null);

  if (!isOpen || images.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      onTouchStart={(e) => {
        swipeStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (swipeStartX.current !== null) {
          const diffX = swipeStartX.current - e.changedTouches[0].clientX;
          if (diffX > 50) {
            setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
          } else if (diffX < -50) {
            setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
          }
          swipeStartX.current = null;
        }
      }}
    >
      <button
        className="absolute top-4 right-4 z-50 p-2 text-white/70 hover:text-white bg-black/20 hover:bg-black/40 rounded-full backdrop-blur-md transition-all cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <div className="absolute top-4 left-4 z-50 px-3 py-1.5 text-sm font-bold text-white bg-black/40 rounded-full backdrop-blur-md">
        {currentIndex + 1} / {images.length}
      </div>

      {images.length > 1 && (
        <button
          className="hidden sm:block absolute left-4 top-1/2 -translate-y-1/2 z-50 p-2 text-white/70 hover:text-white bg-black/20 hover:bg-black/60 rounded-full backdrop-blur-md transition-all cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}

      {images.length > 1 && (
        <button
          className="hidden sm:block absolute right-4 top-1/2 -translate-y-1/2 z-50 p-2 text-white/70 hover:text-white bg-black/20 hover:bg-black/60 rounded-full backdrop-blur-md transition-all cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      <img
        src={`https://image.tmdb.org/t/p/original${images[currentIndex]}`}
        alt={`${title} - Image ${currentIndex + 1}`}
        className="max-w-[90vw] max-h-[90vh] object-contain rounded shadow-2xl pointer-events-none"
        onClick={(e) => e.stopPropagation()}
      />

      {images.length > 1 && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 sm:hidden px-4 py-2 bg-black/40 backdrop-blur-md rounded-full text-white/70 text-xs font-bold tracking-wider uppercase pointer-events-none">
          Swipe to see more
        </div>
      )}
    </div>
  );
}
