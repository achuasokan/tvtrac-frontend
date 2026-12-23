"use client";

import { useParams, useRouter } from "next/navigation";
import { CreateListModal } from "@/features/lists/components/CreateListModal";
import { ListDetailGrid } from "@/features/lists/components/ListDetailGrid";
import { ListDetailHeader } from "@/features/lists/components/ListDetailHeader";
import { SearchAndAddModal } from "@/features/lists/components/SearchAndAddModal";
import { useListDetailPage } from "@/features/lists/hooks/useListDetailPage";
import { Toast } from "@/components/ui/Toast";

/**
 * List detail route composing personal custom lists and curated collections,
 * sortable grids, batch metadata hydration, and edit/add modals.
 */
export default function ListDetailsPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();

  const {
    isCurated,
    curatedDef,
    list,
    lists,
    isLoading,
    isCuratedLoading,
    isAlreadyCloned,
    isClonedCopy,
    displayTitle,
    displayDescription,
    heroBackdrop,
    itemsDetails,
    filteredAndSortedItems,
    userVisibleLimit,
    isLoadingUserBatch,
    handleLoadMoreUserList,
    hasMoreCurated,
    isLoadingMore,
    loadMoreCurated,
    sortBy,
    setSortBy,
    mediaFilter,
    setMediaFilter,
    viewMode,
    setViewMode,
    searchQuery,
    setSearchQuery,
    isScrolled,
    isSearchModalOpen,
    setIsSearchModalOpen,
    isEditModalOpen,
    setIsEditModalOpen,
    isEditing,
    setIsEditing,
    isReordering,
    setIsReordering,
    localItems,
    selectedItems,
    setSelectedItems,
    isCloning,
    toastMessage,
    sensors,
    handleCloneList,
    handleToggleSelect,
    handleBulkDelete,
    handleStartReorder,
    handleDragEnd,
    handleSaveOrder,
  } = useListDetailPage(id);

  if (isCurated && !curatedDef) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white p-4">
        <h1 className="text-2xl font-bold mb-4">Featured list not found</h1>
        <button
          onClick={() => router.push("/lists")}
          className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  if (!isCurated && !list) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white p-4">
        <h1 className="text-2xl font-bold mb-4">List not found</h1>
        <button
          onClick={() => router.push("/lists")}
          className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  const isGridLoading = isCuratedLoading || (!isCurated && isLoading && lists.length === 0);

  return (
    <div className="min-h-screen bg-black pb-24 relative overflow-x-hidden">
      {heroBackdrop && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 sm:h-80 md:h-96 overflow-hidden z-0">
          <img
            src={heroBackdrop}
            alt=""
            className="w-full h-full object-cover opacity-65 blur-2xl scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/45 to-black" />
        </div>
      )}

      <ListDetailHeader
        onBack={() => router.push("/lists")}
        displayTitle={displayTitle}
        displayDescription={displayDescription}
        isScrolled={isScrolled}
        isCurated={isCurated}
        isAlreadyCloned={isAlreadyCloned}
        isClonedCopy={isClonedCopy}
        isCloning={isCloning}
        onCloneList={handleCloneList}
        isReordering={isReordering}
        isEditing={isEditing}
        selectedCount={selectedItems.size}
        onCancelReorder={() => setIsReordering(false)}
        onSaveOrder={handleSaveOrder}
        onCancelEdit={() => {
          setIsEditing(false);
          setSelectedItems(new Set());
        }}
        onBulkDelete={handleBulkDelete}
        onOpenSearchModal={() => setIsSearchModalOpen(true)}
        onOpenEditModal={() => setIsEditModalOpen(true)}
        onStartReorder={handleStartReorder}
        onStartEditing={() => setIsEditing(true)}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        itemCount={filteredAndSortedItems.length}
        mediaFilter={mediaFilter}
        onMediaFilterChange={setMediaFilter}
        sortBy={sortBy}
        onSortChange={setSortBy}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      <ListDetailGrid
        listId={id}
        isCurated={isCurated}
        isLoading={isGridLoading}
        viewMode={viewMode}
        filteredAndSortedItems={filteredAndSortedItems}
        localItems={localItems}
        itemsDetails={itemsDetails}
        isEditing={isEditing}
        isReordering={isReordering}
        selectedItems={selectedItems}
        onToggleSelect={handleToggleSelect}
        userVisibleLimit={userVisibleLimit}
        isLoadingUserBatch={isLoadingUserBatch}
        onLoadMoreUser={handleLoadMoreUserList}
        hasMoreCurated={hasMoreCurated}
        isLoadingMoreCurated={isLoadingMore}
        onLoadMoreCurated={loadMoreCurated}
        sensors={sensors}
        onDragEnd={handleDragEnd}
        searchQuery={searchQuery}
      />

      {!isCurated && (
        <>
          <SearchAndAddModal
            isOpen={isSearchModalOpen}
            onClose={() => setIsSearchModalOpen(false)}
            listId={id}
          />

          <CreateListModal
            isOpen={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            editList={list}
          />
        </>
      )}

      <Toast message={toastMessage} />
    </div>
  );
}
