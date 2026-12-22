"use client";

import { Check, Eye } from "lucide-react";
import { withAlpha } from "../utils/franchiseTimeline";

interface WatchedBadgeButtonProps {
  isWatched: boolean;
  isToggling: boolean;
  onClick: (e: React.MouseEvent) => void;
  accentColor: string;
}

export function WatchedBadgeButton({
  isWatched,
  isToggling,
  onClick,
  accentColor,
}: WatchedBadgeButtonProps) {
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
