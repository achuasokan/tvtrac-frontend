"use client";

import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { WatchedSeed } from "../data/discoverCatalog";

interface WatchedSeedModalProps {
  isOpen: boolean;
  watchedSeeds: WatchedSeed[];
  activeSeedKey: string | null;
  onSelectSeed: (key: string) => void;
  onClose: () => void;
}

export function WatchedSeedModal({
  isOpen,
  watchedSeeds,
  activeSeedKey,
  onSelectSeed,
  onClose,
}: WatchedSeedModalProps) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="sm:hidden fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm flex items-end justify-center"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[82vh] flex flex-col bg-zinc-950/88 backdrop-blur-2xl border-t border-x border-white/10 rounded-t-3xl shadow-[0_-12px_50px_rgba(0,0,0,0.95)] overflow-hidden pb-[env(safe-area-inset-bottom)]"
          >
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-zinc-700" />
            </div>

            <div className="flex items-start justify-between px-5 pt-2 pb-3 border-b border-white/5">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white">Because you watched …</h3>
                <p className="text-xs text-zinc-400 mt-0.5">Pick a title to get more like it</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="overflow-y-auto p-3 space-y-1.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {watchedSeeds.map((seed) => {
                const isSelected = activeSeedKey === seed.key;
                return (
                  <button
                    key={seed.key}
                    type="button"
                    onClick={() => {
                      onSelectSeed(seed.key);
                      onClose();
                    }}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-2xl text-left transition-all cursor-pointer ${
                      isSelected ? "bg-white/10" : "hover:bg-white/[0.05]"
                    }`}
                  >
                    <div className="w-11 aspect-[2/3] rounded-lg overflow-hidden bg-zinc-900 shrink-0 border border-white/10">
                      {seed.posterPath ? (
                        <img
                          src={`https://image.tmdb.org/t/p/w185${seed.posterPath}`}
                          alt={seed.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] text-zinc-600">
                          —
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-white truncate">{seed.title}</p>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        {seed.mediaType === "tv" ? "Series" : "Movie"}
                        {seed.year ? ` • ${seed.year}` : ""}
                      </p>
                      <p className="text-[11px] text-zinc-400 font-medium mt-0.5">
                        {seed.statusLabel}
                      </p>
                    </div>

                    {isSelected && (
                      <div className="w-6 h-6 rounded-full bg-white text-black flex items-center justify-center shrink-0 shadow">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
