"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { Tv, Film } from "lucide-react";
import ShowsPage from "@/app/shows/page";
import MoviesPage from "@/app/movies/page";

type WatchlistTab = "shows" | "movies";

function WatchlistContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const activeTab: WatchlistTab =
    searchParams?.get("tab") === "movies" ? "movies" : "shows";

  const handleTabChange = (tab: WatchlistTab) => {
    if (tab === activeTab) return;
    const params = new URLSearchParams(searchParams?.toString() || "");
    if (tab === "shows") {
      params.delete("tab");
    } else {
      params.set("tab", tab);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      {/* Media Type Switcher */}
      <div className="bg-[#050505] pt-4 pb-1 px-4 flex justify-center">
        <div className="inline-flex items-center bg-zinc-900/70 border border-zinc-800/80 rounded-full p-1 gap-1">
          <button
            type="button"
            onClick={() => handleTabChange("shows")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "shows"
                ? "bg-[#2dd4bf]/15 text-[#2dd4bf]"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Tv size={14} />
            <span>Shows</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("movies")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "movies"
                ? "bg-[#2dd4bf]/15 text-[#2dd4bf]"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Film size={14} />
            <span>Movies</span>
          </button>
        </div>
      </div>

      {activeTab === "shows" ? <ShowsPage /> : <MoviesPage />}
    </div>
  );
}

export default function WatchlistPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050505] flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-zinc-700 border-t-zinc-400 rounded-full animate-spin" />
        </div>
      }
    >
      <WatchlistContent />
    </Suspense>
  );
}
