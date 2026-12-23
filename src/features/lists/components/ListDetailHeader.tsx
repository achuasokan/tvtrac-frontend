"use client";

import { useState } from "react";
import {
  MediaFilter,
  SORT_OPTIONS,
  SortOption,
  ViewMode,
  getActiveSortLabel,
} from "../utils/listDetailOptions";

interface ListOptionsMenuProps {
  onEditDetails: () => void;
  onStartReorder: () => void;
  onStartBulkRemove: () => void;
  onClose: () => void;
}

function ListOptionsMenu({
  onEditDetails,
  onStartReorder,
  onStartBulkRemove,
  onClose,
}: ListOptionsMenuProps) {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute right-0 top-full mt-2 w-max min-w-[160px] bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm shadow-[0_12px_40px_rgba(0,0,0,0.9)] py-1 z-50 animate-in fade-in zoom-in-95 duration-100 overflow-hidden">
        <button
          onClick={() => {
            onEditDetails();
            onClose();
          }}
          className="w-full flex items-center gap-3 px-3 py-1.5 text-xs text-left text-zinc-300 hover:bg-zinc-900 hover:text-white transition-colors cursor-pointer font-medium whitespace-nowrap"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 opacity-70 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
          Edit Details
        </button>
        <button
          onClick={() => {
            onStartReorder();
            onClose();
          }}
          className="w-full flex items-center gap-3 px-3 py-1.5 text-xs text-left text-zinc-300 hover:bg-zinc-900 hover:text-white transition-colors cursor-pointer font-medium whitespace-nowrap"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 opacity-70 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
          </svg>
          Reorder Items
        </button>
        <button
          onClick={() => {
            onStartBulkRemove();
            onClose();
          }}
          className="w-full sm:hidden flex items-center gap-3 px-3 py-1.5 text-xs text-left text-red-400 hover:bg-red-950/30 hover:text-red-300 transition-colors cursor-pointer font-medium mt-1 whitespace-nowrap"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 opacity-70 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Remove Items
        </button>
      </div>
    </>
  );
}

interface ModeActionButtonsProps {
  isReordering: boolean;
  isEditing: boolean;
  selectedCount: number;
  onCancelReorder: () => void;
  onSaveOrder: () => void;
  onCancelEdit: () => void;
  onBulkDelete: () => void;
}

function ModeActionButtons({
  isReordering,
  isEditing,
  selectedCount,
  onCancelReorder,
  onSaveOrder,
  onCancelEdit,
  onBulkDelete,
}: ModeActionButtonsProps) {
  if (isReordering) {
    return (
      <>
        <button
          onClick={onCancelReorder}
          className="flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-bold text-xs tracking-wider uppercase bg-zinc-900/90 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-zinc-700/80 hover:border-zinc-500 shadow-lg active:scale-95 transition-all cursor-pointer backdrop-blur-md"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
          <span>Cancel</span>
        </button>
        <button
          onClick={onSaveOrder}
          className="group flex items-center gap-1.5 px-4 sm:px-5 py-1.5 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-black text-xs sm:text-sm tracking-wide bg-gradient-to-r from-[#d98a59] via-[#fed7b8] to-[#d98a59] text-black shadow-[0_0_20px_rgba(217,138,89,0.4)] hover:shadow-[0_0_28px_rgba(217,138,89,0.65)] hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer border border-white/25"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 stroke-[2.5] text-black group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <span>Save Order</span>
        </button>
      </>
    );
  }

  if (isEditing) {
    return (
      <>
        <button
          onClick={onCancelEdit}
          className="flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-bold text-xs tracking-wider uppercase bg-zinc-900/90 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-zinc-700/80 hover:border-zinc-500 shadow-lg active:scale-95 transition-all cursor-pointer backdrop-blur-md"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
          <span>Cancel</span>
        </button>
        {selectedCount > 0 && (
          <button
            onClick={onBulkDelete}
            className="flex items-center gap-1.5 px-4 sm:px-5 py-1.5 sm:py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-black text-xs sm:text-sm tracking-wide bg-gradient-to-r from-red-600 via-rose-500 to-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_28px_rgba(239,68,68,0.6)] hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer border border-red-400/30"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span>Delete ({selectedCount})</span>
          </button>
        )}
      </>
    );
  }

  return null;
}

interface ListDetailHeaderProps {
  onBack: () => void;
  displayTitle?: string;
  displayDescription?: string;
  isScrolled: boolean;
  isCurated: boolean;
  isAlreadyCloned: boolean;
  isClonedCopy: boolean;
  isCloning: boolean;
  onCloneList: () => void;
  isReordering: boolean;
  isEditing: boolean;
  selectedCount: number;
  onCancelReorder: () => void;
  onSaveOrder: () => void;
  onCancelEdit: () => void;
  onBulkDelete: () => void;
  onOpenSearchModal: () => void;
  onOpenEditModal: () => void;
  onStartReorder: () => void;
  onStartEditing: () => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  itemCount: number;
  mediaFilter: MediaFilter;
  onMediaFilterChange: (next: MediaFilter) => void;
  sortBy: SortOption;
  onSortChange: (next: SortOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (next: ViewMode) => void;
}

/**
 * Renders both the scrolled sticky compact bar and the expanded List Details header,
 * search input, media-type filter, sort selector, and Grid/List view toggle.
 */
export function ListDetailHeader({
  onBack,
  displayTitle,
  displayDescription,
  isScrolled,
  isCurated,
  isAlreadyCloned,
  isClonedCopy,
  isCloning,
  onCloneList,
  isReordering,
  isEditing,
  selectedCount,
  onCancelReorder,
  onSaveOrder,
  onCancelEdit,
  onBulkDelete,
  onOpenSearchModal,
  onOpenEditModal,
  onStartReorder,
  onStartEditing,
  searchQuery,
  onSearchQueryChange,
  itemCount,
  mediaFilter,
  onMediaFilterChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
}: ListDetailHeaderProps) {
  const [openMenu, setOpenMenu] = useState<"sticky" | "expanded" | null>(null);
  const [isSortOpen, setIsSortOpen] = useState(false);

  return (
    <>
      {/* Compact Sticky Header */}
      <div
        className={`fixed top-0 left-0 right-0 z-50 bg-[#050505]/95 backdrop-blur-md border-b border-white/10 shadow-lg transition-all duration-300 flex items-center justify-between h-16 px-4 max-w-7xl mx-auto ${
          isScrolled
            ? "opacity-100 pointer-events-auto translate-y-0"
            : "opacity-0 pointer-events-none -translate-y-4"
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Lists"
            className="group flex items-center justify-center w-9 h-9 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900/90 hover:bg-zinc-850 text-zinc-400 hover:text-white border border-zinc-800/90 hover:border-[#2dd4bf]/50 hover:shadow-[0_0_15px_rgba(45,212,191,0.18)] active:scale-95 transition-all duration-200 cursor-pointer shrink-0 outline-none focus:outline-none focus:ring-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <h1 className="text-lg font-bold text-white truncate max-w-[200px] sm:max-w-xs">
            {displayTitle}
          </h1>
        </div>

        {isCurated ? (
          !isAlreadyCloned && (
            <button
              onClick={onCloneList}
              disabled={isCloning}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white text-black font-bold rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm text-xs hover:bg-zinc-200 transition-all shadow-lg disabled:opacity-50 cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              {isCloning ? "Saving..." : "Save to My Lists"}
            </button>
          )
        ) : (
          <div className="flex items-center gap-2">
            {isReordering || isEditing ? (
              <ModeActionButtons
                isReordering={isReordering}
                isEditing={isEditing}
                selectedCount={selectedCount}
                onCancelReorder={onCancelReorder}
                onSaveOrder={onSaveOrder}
                onCancelEdit={onCancelEdit}
                onBulkDelete={onBulkDelete}
              />
            ) : (
              <>
                <button
                  onClick={onOpenSearchModal}
                  className="p-2 bg-white text-black rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm hover:bg-zinc-200 transition-all shadow-lg cursor-pointer"
                  title="Add Movie / Show"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                </button>
                <div className="relative">
                  <button
                    onClick={() => setOpenMenu(openMenu === "sticky" ? null : "sticky")}
                    className="flex items-center justify-center w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 text-white shadow-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                    title="List Options"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM16 12a2 2 0 100-4 2 2 0 000 4z" />
                    </svg>
                  </button>
                  {openMenu === "sticky" && (
                    <ListOptionsMenu
                      onEditDetails={onOpenEditModal}
                      onStartReorder={onStartReorder}
                      onStartBulkRemove={onStartEditing}
                      onClose={() => setOpenMenu(null)}
                    />
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Main Expanded Header */}
      <div className="relative z-30 pt-4 pb-0 px-4 max-w-7xl mx-auto">
        <div className="flex items-center justify-between gap-2.5 sm:gap-3.5 mb-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Lists"
            className="group flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm bg-zinc-900/90 hover:bg-zinc-850 text-zinc-400 hover:text-white border border-zinc-800/90 hover:border-[#2dd4bf]/50 hover:shadow-[0_0_15px_rgba(45,212,191,0.18)] active:scale-95 transition-all duration-200 cursor-pointer shrink-0 outline-none focus:outline-none focus:ring-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:-translate-x-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>

          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight min-w-0 flex-1 truncate">
            {displayTitle}
          </h1>

          {!isCurated && (
            <div className="flex items-center gap-2 shrink-0 ml-auto">
              {isReordering || isEditing ? (
                <ModeActionButtons
                  isReordering={isReordering}
                  isEditing={isEditing}
                  selectedCount={selectedCount}
                  onCancelReorder={onCancelReorder}
                  onSaveOrder={onSaveOrder}
                  onCancelEdit={onCancelEdit}
                  onBulkDelete={onBulkDelete}
                />
              ) : (
                <div className="relative">
                  <button
                    onClick={() => setOpenMenu(openMenu === "expanded" ? null : "expanded")}
                    className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-zinc-900 border border-zinc-800 text-white shadow-lg hover:bg-zinc-800 transition-colors"
                    title="List Options"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM16 12a2 2 0 100-4 2 2 0 000 4z" />
                    </svg>
                  </button>
                  {openMenu === "expanded" && (
                    <ListOptionsMenu
                      onEditDetails={onOpenEditModal}
                      onStartReorder={onStartReorder}
                      onStartBulkRemove={onStartEditing}
                      onClose={() => setOpenMenu(null)}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {isCurated ? (
          <div className="text-zinc-400 text-sm font-medium mb-4 tracking-wide">
            tvtrac curated collection
          </div>
        ) : displayDescription ? (
          <p className="text-zinc-400 mb-4 max-w-2xl text-sm sm:text-base">{displayDescription}</p>
        ) : null}

        {/* Toolbar: Search, Filter, Actions & Sort */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mt-4 pt-4 border-t border-white/5">
          <div className="flex items-center gap-2 w-full sm:w-auto flex-1 max-w-md">
            <div className="group relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Search in this list..."
                className="w-full bg-zinc-950/80 border border-zinc-800 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm px-4 py-2 pl-10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#2dd4bf]/70 focus:shadow-[0_0_20px_rgba(45,212,191,0.25)] transition-all"
              />
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-zinc-500 group-focus-within:text-[#2dd4bf] absolute left-3.5 top-3 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchQuery && (
                <button
                  onClick={() => onSearchQueryChange("")}
                  className="absolute right-3 top-2.5 text-zinc-500 hover:text-white"
                >
                  ✕
                </button>
              )}
            </div>

            {isCurated ? (
              !isAlreadyCloned && (
                <button
                  onClick={onCloneList}
                  disabled={isCloning}
                  className="flex items-center justify-center gap-2 bg-white text-black px-4 py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-bold text-sm hover:bg-zinc-200 transition-all shadow-lg whitespace-nowrap disabled:opacity-50 cursor-pointer"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <span>{isCloning ? "Saving..." : "Save List"}</span>
                </button>
              )
            ) : (
              !isClonedCopy &&
              !isReordering && (
                <button
                  onClick={onOpenSearchModal}
                  className="flex items-center justify-center gap-2 bg-white text-black px-4 py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm font-bold text-sm hover:bg-zinc-200 transition-all shadow-lg active:scale-95 whitespace-nowrap cursor-pointer"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  <span>Add Item</span>
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="flex items-stretch sm:items-center bg-zinc-900/30 border border-zinc-800 rounded-lg shadow-sm flex-1 sm:flex-none">
              <div className="flex items-center justify-center gap-1.5 px-3 py-2 text-zinc-400 text-[10px] sm:text-[11px] font-bold tracking-widest uppercase border-r border-zinc-800 whitespace-nowrap">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
                {itemCount} items
              </div>

              {isReordering ? (
                <div className="flex items-center gap-1.5 px-3 sm:px-4 py-2 text-amber-400/90 text-xs font-semibold tracking-wide whitespace-nowrap">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 animate-pulse text-[#d98a59]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                  </svg>
                  <span>Drag cards to reorder</span>
                </div>
              ) : (
                <div className="relative flex-1 sm:flex-none flex">
                  <button
                    onClick={() => setIsSortOpen(!isSortOpen)}
                    className="flex items-center justify-between sm:justify-start w-full gap-2 bg-transparent text-zinc-300 text-sm px-3 sm:px-4 py-2 hover:text-white transition-colors outline-none h-full cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 truncate max-w-[160px] sm:max-w-none text-left">
                      {mediaFilter !== "all" && (
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#2dd4bf]">
                          {mediaFilter === "movie" ? "Movies" : "TV"} ·
                        </span>
                      )}
                      <span className="truncate">{getActiveSortLabel(sortBy)}</span>
                    </span>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className={`h-4 w-4 transition-transform flex-shrink-0 ${
                        isSortOpen ? "rotate-180" : ""
                      }`}
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>

                  {isSortOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setIsSortOpen(false)} />
                      <div className="absolute right-0 left-0 sm:left-auto top-full mt-2 sm:w-56 bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm shadow-[0_12px_40px_rgba(0,0,0,0.9)] py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 overflow-hidden">
                        {!isCurated && (
                          <div className="px-2 pb-1.5 mb-1 border-b border-zinc-800/80">
                            <div className="grid grid-cols-3 gap-1 bg-zinc-900/70 p-0.5 rounded-lg">
                              {(
                                [
                                  { value: "all", label: "All" },
                                  { value: "movie", label: "Movies" },
                                  { value: "tv", label: "TV" },
                                ] as const
                              ).map((option) => (
                                <button
                                  key={option.value}
                                  type="button"
                                  onClick={() => onMediaFilterChange(option.value)}
                                  className={`py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                                    mediaFilter === option.value
                                      ? "bg-[#2dd4bf]/15 text-[#2dd4bf]"
                                      : "text-zinc-400 hover:text-white"
                                  }`}
                                >
                                  {option.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {SORT_OPTIONS.map((option) => (
                          <button
                            key={option.value}
                            onClick={() => {
                              onSortChange(option.value);
                              setIsSortOpen(false);
                            }}
                            className={`block w-full text-left px-3 py-1.5 text-xs transition-colors cursor-pointer truncate ${
                              sortBy === option.value
                                ? "bg-[#2dd4bf]/15 text-[#2dd4bf] font-bold"
                                : "text-zinc-300 hover:bg-zinc-900 hover:text-white font-medium"
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center bg-zinc-900/40 border border-zinc-800 rounded-lg p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onViewModeChange("grid")}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-zinc-800 text-[#2dd4bf]"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
                aria-label="Grid View"
                title="Grid View"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange("list")}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  viewMode === "list"
                    ? "bg-zinc-800 text-[#2dd4bf]"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
                aria-label="Compact List View"
                title="Compact List View"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
