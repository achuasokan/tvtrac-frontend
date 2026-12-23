"use client";

import { closestCenter, DndContext, DragEndEvent, SensorDescriptor, SensorOptions } from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy } from "@dnd-kit/sortable";
import { InfiniteScroll } from "@/components/ui/InfiniteScroll";
import { SortableListItemCard } from "@/features/lists/components/ListItemCard";
import { ViewMode } from "../utils/listDetailOptions";
import { CuratedListItem } from "./CuratedListItem";

interface ListDetailGridProps {
  listId: string;
  isCurated: boolean;
  isLoading: boolean;
  viewMode: ViewMode;
  filteredAndSortedItems: any[];
  localItems: any[];
  itemsDetails: Record<string, any>;
  isEditing: boolean;
  isReordering: boolean;
  selectedItems: Set<string>;
  onToggleSelect: (key: string) => void;
  userVisibleLimit: number;
  isLoadingUserBatch: boolean;
  onLoadMoreUser: () => void;
  hasMoreCurated: boolean;
  isLoadingMoreCurated: boolean;
  onLoadMoreCurated: () => void;
  sensors: SensorDescriptor<SensorOptions>[];
  onDragEnd: (event: DragEndEvent) => void;
  searchQuery: string;
}

/**
 * Renders the List Details body: view-mode-matched skeletons, personal sortable grid/list
 * with drag-and-drop reordering, curated paginated items, or empty state message.
 */
export function ListDetailGrid({
  listId,
  isCurated,
  isLoading,
  viewMode,
  filteredAndSortedItems,
  localItems,
  itemsDetails,
  isEditing,
  isReordering,
  selectedItems,
  onToggleSelect,
  userVisibleLimit,
  isLoadingUserBatch,
  onLoadMoreUser,
  hasMoreCurated,
  isLoadingMoreCurated,
  onLoadMoreCurated,
  sensors,
  onDragEnd,
  searchQuery,
}: ListDetailGridProps) {
  const layoutClass =
    viewMode === "list"
      ? "grid grid-cols-1 md:grid-cols-2 gap-3.5"
      : "grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2.5 sm:gap-4";

  const visibleUserItems = isReordering
    ? localItems
    : filteredAndSortedItems.slice(0, userVisibleLimit);

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 py-5 sm:py-8">
      {isLoading ? (
        viewMode === "list" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {[...Array(10)].map((_, idx) => (
              <div
                key={idx}
                className="h-28 sm:h-32 w-full rounded-2xl bg-zinc-900/80 border border-zinc-800/60 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2.5 sm:gap-4">
            {[...Array(16)].map((_, idx) => (
              <div
                key={idx}
                className="aspect-[2/3] w-full rounded-xl bg-zinc-900/80 border border-zinc-800/60 animate-pulse overflow-hidden"
              />
            ))}
          </div>
        )
      ) : filteredAndSortedItems.length > 0 ? (
        !isCurated ? (
          <InfiniteScroll
            hasMore={!isReordering && userVisibleLimit < filteredAndSortedItems.length}
            isLoading={isLoadingUserBatch}
            onLoadMore={onLoadMoreUser}
          >
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext
                items={visibleUserItems.map((item) => `${item.mediaType}-${item.tmdbId}`)}
                strategy={rectSortingStrategy}
              >
                <div className={layoutClass}>
                  {visibleUserItems.map((item, idx) => {
                    const key = `${item.mediaType}-${item.tmdbId}`;
                    return (
                      <SortableListItemCard
                        key={key}
                        id={key}
                        item={item}
                        listId={listId}
                        details={itemsDetails[key]}
                        isEditing={isEditing}
                        isReordering={isReordering}
                        isSelected={selectedItems.has(key)}
                        onToggleSelect={onToggleSelect}
                        index={idx}
                        viewMode={viewMode}
                      />
                    );
                  })}
                </div>
              </SortableContext>
            </DndContext>
          </InfiniteScroll>
        ) : (
          <InfiniteScroll
            hasMore={hasMoreCurated}
            isLoading={isLoadingMoreCurated}
            onLoadMore={onLoadMoreCurated}
          >
            <div className={layoutClass}>
              {filteredAndSortedItems.map((item, idx) => (
                <CuratedListItem
                  key={`${item.mediaType}-${item.tmdbId}`}
                  item={item}
                  idx={idx}
                  detail={itemsDetails[`${item.mediaType}-${item.tmdbId}`]}
                  viewMode={viewMode}
                />
              ))}
            </div>
          </InfiniteScroll>
        )
      ) : (
        <div className="text-center py-20 text-zinc-500">
          {searchQuery ? "No matching items found for your search." : "This list is empty."}
        </div>
      )}
    </div>
  );
}
