"use client";

import { CuratedListDef } from "../data/curatedLists";
import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { FolderListCard } from "./FolderListCard";

interface CuratedListCardProps {
  curatedList: CuratedListDef;
}

export function CuratedListCard({ curatedList }: CuratedListCardProps) {
  const { data: postersData, isLoading } = useQuery({
    queryKey: ["curated-list-folder-cover", curatedList.id],
    queryFn: async () => {
      const queryParams = new URLSearchParams({
        type: curatedList.fetchParams.type,
        page: "1",
        ...curatedList.fetchParams.params,
      }).toString();

      const res = await api.get(`/tmdb/discover/advanced?${queryParams}`);
      const results = res.data?.results || [];

      return results
        .slice(0, 4)
        .map((item: any) => {
          if (item.poster_path) {
            return `https://image.tmdb.org/t/p/w500${item.poster_path}`;
          }
          if (item.backdrop_path) {
            return `https://image.tmdb.org/t/p/w500${item.backdrop_path}`;
          }
          return null;
        })
        .filter(Boolean) as string[];
    },
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
  });

  return (
    <FolderListCard
      href={`/lists/${curatedList.id}`}
      title={curatedList.name}
      subtitle={`by tvtrac • ${curatedList.totalCount} titles`}
      count={curatedList.totalCount}
      posters={postersData || []}
      isLoading={isLoading}
    />
  );
}
