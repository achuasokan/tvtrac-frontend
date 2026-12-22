"use client";

import { useCallback, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { RoulettePickButton, RoulettePickItem } from "@/components/ui/RoulettePickButton";
import { FranchiseDef } from "../data/franchises";
import { fetchFranchiseMeta, franchiseMetaQueryKey } from "../utils/franchiseMeta";

export function RandomFranchisePickButton({ franchises }: { franchises: FranchiseDef[] }) {
  const queryClient = useQueryClient();

  const franchiseByName = useMemo(() => {
    const map = new Map<string, FranchiseDef>();
    franchises.forEach((f) => map.set(f.name, f));
    return map;
  }, [franchises]);

  const poolIds = useMemo(() => franchises.map((f) => f.name), [franchises]);
  const poolKey = useMemo(() => `franchises:${poolIds.join("|")}`, [poolIds]);

  const resolveBatch = useCallback(
    async (batchNames: string[]): Promise<Record<string, RoulettePickItem | undefined>> => {
      const results = await Promise.all(
        batchNames.map(async (name) => {
          const franchise = franchiseByName.get(name);
          if (!franchise) return [name, undefined] as const;

          const meta = await queryClient.fetchQuery({
            queryKey: franchiseMetaQueryKey(franchise),
            queryFn: () => fetchFranchiseMeta(franchise),
            staleTime: 1000 * 60 * 60 * 24,
          });

          const item: RoulettePickItem = {
            id: franchise.name,
            title: franchise.name,
            year: meta.yearSpan || undefined,
            rating: null,
            metaExtra: meta.countLabel,
            genres: franchise.categories,
            posterUrl: meta.poster,
            thumbPosterUrl: meta.poster
              ? meta.poster.replace("/t/p/w500", "/t/p/w300")
              : null,
            href: `/discover/franchise/${franchise.type}/${franchise.id}/${encodeURIComponent(
              franchise.name
            )}`,
          };

          return [name, item] as const;
        })
      );

      return Object.fromEntries(results);
    },
    [franchiseByName, queryClient]
  );

  return (
    <RoulettePickButton
      poolIds={poolIds}
      poolKey={poolKey}
      cacheScope="franchise"
      resolveBatch={resolveBatch}
      requireArtwork={false}
      buttonTitle="Pick a random franchise"
      buttonLabel="Pick"
      buttonClassName="h-9 px-3 rounded-xl bg-zinc-900/80 border border-zinc-800/80 text-zinc-300 hover:text-[#2dd4bf] hover:border-[#2dd4bf]/45 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
      shufflingText="Shuffling sagas..."
      pickingText="Picking..."
      eyebrowText="Random Saga Pick"
      actionLabel="Explore Saga"
      errorText="Couldn't shuffle franchises. Try again."
    />
  );
}
