"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useSelector, useDispatch } from "react-redux";
import { RootState, AppDispatch } from "@/store";
import { fetchLists, createNewList, addMovieToList, removeMovieFromList } from "../store/listSlice";
import { Check, Plus, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AddToListModalProps {
  isOpen: boolean;
  onClose: () => void;
  tmdbId: string;
  mediaType: 'movie' | 'tv';
}

export function AddToListModal({ isOpen, onClose, tmdbId, mediaType }: AddToListModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const { lists, isLoading } = useSelector((state: RootState) => state.lists);

  const [isCreating, setIsCreating] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [error, setError] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      dispatch(fetchLists());
      setIsCreating(false);
      setNewListName("");
      setError("");
    }
  }, [isOpen, dispatch]);

  if (typeof document === "undefined") return null;

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) {
      setError("List name is required");
      return;
    }

    setError("");
    setActionLoadingId("new");

    try {
      const newList = await dispatch(createNewList({ name: newListName.trim() })).unwrap();
      await dispatch(
        addMovieToList({
          listId: newList.id,
          data: { tmdbId, mediaType },
        })
      ).unwrap();

      setNewListName("");
      setIsCreating(false);
    } catch (err: any) {
      setError(err || "Failed to create list and add item");
    } finally {
      setActionLoadingId(null);
    }
  };

  const toggleListStatus = async (listId: string, isCurrentlyInList: boolean) => {
    setActionLoadingId(listId);
    setError("");

    try {
      if (isCurrentlyInList) {
        await dispatch(
          removeMovieFromList({
            listId,
            data: { tmdbId, mediaType },
          })
        ).unwrap();
      } else {
        await dispatch(
          addMovieToList({
            listId,
            data: { tmdbId, mediaType },
          })
        ).unwrap();
      }
    } catch (err: any) {
      setError(err || "Failed to update list");
    } finally {
      setActionLoadingId(null);
    }
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[320px] sm:max-w-[340px] flex flex-col bg-[#0c0c0e]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.95)] overflow-hidden"
          >
            {/* Minimal Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <h2 className="text-sm font-bold text-white tracking-tight">Add to List</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Clean List Rows (Hidden Scrollbar) */}
            <div className="overflow-y-auto max-h-[52vh] sm:max-h-[340px] p-2 space-y-0.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {isLoading && lists.length === 0 ? (
                <div className="flex items-center justify-center py-8">
                  <span className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                </div>
              ) : lists.length > 0 ? (
                lists.map((list) => {
                  const isInList = list.items.some(
                    (item) => item.tmdbId === tmdbId && item.mediaType === mediaType
                  );
                  const isProcessing = actionLoadingId === list.id;

                  return (
                    <button
                      key={list.id}
                      type="button"
                      onClick={() => toggleListStatus(list.id, isInList)}
                      disabled={actionLoadingId !== null}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-sm transition-colors cursor-pointer disabled:opacity-50 ${
                        isInList
                          ? "bg-white/10 border border-white/15 text-white font-semibold"
                          : "border border-transparent text-zinc-300 hover:bg-white/[0.06] hover:text-white font-medium"
                      }`}
                    >
                      <span className="truncate">{list.name}</span>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-xs text-zinc-500 tabular-nums">
                          {list.items.length}
                        </span>
                        {isProcessing ? (
                          <span className="w-4 h-4 border-2 border-white/30 border-t-[#2dd4bf] rounded-full animate-spin" />
                        ) : (
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors ${
                              isInList
                                ? "bg-[#2dd4bf] text-black"
                                : "border border-white/20"
                            }`}
                          >
                            {isInList && <Check className="w-2.5 h-2.5 stroke-[3.5]" />}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              ) : (
                <p className="text-center py-6 text-xs text-zinc-500">No lists yet.</p>
              )}
            </div>

            {/* Minimal Footer */}
            <div className="border-t border-white/10 p-2">
              {error && (
                <p className="text-red-400 text-[11px] mb-2 px-2 text-center">{error}</p>
              )}

              {isCreating ? (
                <form onSubmit={handleCreateAndAdd} className="p-1.5 space-y-2">
                  <input
                    type="text"
                    autoFocus
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    placeholder="Enter list name..."
                    maxLength={50}
                    className="w-full bg-white/[0.06] border border-white/15 focus:border-white/35 rounded-xl px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none transition-colors"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreating(false);
                        setNewListName("");
                        setError("");
                      }}
                      className="cursor-pointer px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-white transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!newListName.trim() || actionLoadingId === "new"}
                      className="cursor-pointer px-3.5 py-1.5 bg-white hover:bg-zinc-200 text-black text-xs font-bold rounded-lg transition-colors disabled:opacity-40"
                    >
                      {actionLoadingId === "new" ? "Creating..." : "Create"}
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsCreating(true)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Create New List</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
