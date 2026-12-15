"use client";

import { useState } from "react";
import { IList } from "../types";
import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { FolderListCard } from "./FolderListCard";

interface ListCardProps {
  list: IList;
  onDelete?: (id: string) => void;
  onEdit?: (list: IList) => void;
}

export function ListCard({ list, onDelete, onEdit }: ListCardProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const { data: postersData, isLoading } = useQuery({
    queryKey: ["list-folder-cover", list.id, list.items?.slice(0, 4).map((i) => i.tmdbId).join(",")],
    queryFn: async () => {
      if (!list.items || list.items.length === 0) return [];

      const top4 = list.items.slice(0, 4);
      const fetchedPosters = await Promise.all(
        top4.map(async (item) => {
          try {
            const res = await api.get(`/tmdb/title/${item.mediaType}/${item.tmdbId}`);
            if (res.data?.poster_path) {
              return `https://image.tmdb.org/t/p/w500${res.data.poster_path}`;
            }
            if (res.data?.backdrop_path) {
              return `https://image.tmdb.org/t/p/w780${res.data.backdrop_path}`;
            }
            return null;
          } catch {
            return null;
          }
        })
      );

      return fetchedPosters.filter(Boolean) as string[];
    },
    enabled: Boolean(list.items && list.items.length > 0),
    staleTime: 1000 * 60 * 5,
  });

  const itemCount = list.items?.length || 0;
  const subtitle = `${itemCount} ${itemCount === 1 ? "title" : "titles"}`;

  const menuSlot =
    onDelete || onEdit ? (
      <div className="relative" onMouseLeave={() => setIsMenuOpen(false)}>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsMenuOpen((prev) => !prev);
          }}
          className="cursor-pointer text-white p-1 rounded-full bg-black/55 hover:bg-black/85 backdrop-blur-md border border-white/15 shadow-md transition-all md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
          aria-label="Options"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.5}
              d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z"
            />
          </svg>
        </button>

        {isMenuOpen && (
          <div className="absolute top-full right-0 pt-1.5 w-36 z-50">
            <div className="bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm shadow-[0_12px_40px_rgba(0,0,0,0.9)] overflow-hidden py-1 animate-in fade-in zoom-in-95 duration-150">
              {onEdit && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsMenuOpen(false);
                    onEdit(list);
                  }}
                  className="cursor-pointer w-full text-left px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-900 hover:text-white transition-colors font-medium"
                >
                  Edit Details
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsMenuOpen(false);
                    onDelete(list.id);
                  }}
                  className="cursor-pointer w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-950/30 hover:text-red-300 transition-colors font-medium"
                >
                  Delete List
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    ) : null;

  return (
    <FolderListCard
      href={`/lists/${list.id}`}
      title={list.name}
      subtitle={subtitle}
      count={itemCount}
      posters={postersData || []}
      isLoading={isLoading}
      actionSlot={menuSlot}
    />
  );
}
