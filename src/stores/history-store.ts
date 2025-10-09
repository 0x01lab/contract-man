import { create } from "zustand";

import type { ExecutionStatus, HistoryEntry } from "@/types/history";

type HistoryState = {
  entries: HistoryEntry[];
  selectedEntryId?: string;
  addEntry: (entry: HistoryEntry) => void;
  updateEntryStatus: (id: string, status: ExecutionStatus) => void;
  toggleFavorite: (id: string) => void;
  selectEntry: (id?: string) => void;
  removeEntry: (id: string) => void;
  clearHistory: () => void;
};

const MAX_ENTRIES = 50;

export const useHistoryStore = create<HistoryState>((set) => ({
  entries: [],
  selectedEntryId: undefined,
  addEntry: (entry) =>
    set((state) => {
      const existingIndex = state.entries.findIndex(
        (item) => item.id === entry.id
      );
      let nextEntries: HistoryEntry[];
      if (existingIndex !== -1) {
        nextEntries = [...state.entries];
        nextEntries[existingIndex] = {
          ...state.entries[existingIndex],
          ...entry,
          updatedAt: Date.now(),
        };
      } else {
        nextEntries = [
          { ...entry, createdAt: entry.createdAt ?? Date.now(), updatedAt: Date.now() },
          ...state.entries,
        ].slice(0, MAX_ENTRIES);
      }
      return {
        entries: nextEntries,
        selectedEntryId: state.selectedEntryId ?? entry.id,
      };
    }),
  updateEntryStatus: (id, status) =>
    set((state) => ({
      entries: state.entries.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              updatedAt: Date.now(),
            }
          : item
      ),
    })),
  toggleFavorite: (id) =>
    set((state) => ({
      entries: state.entries.map((item) =>
        item.id === id
          ? {
              ...item,
              favorite: !item.favorite,
              updatedAt: Date.now(),
            }
          : item
      ),
    })),
  selectEntry: (id) => set({ selectedEntryId: id }),
  removeEntry: (id) =>
    set((state) => ({
      entries: state.entries.filter((item) => item.id !== id),
      selectedEntryId:
        state.selectedEntryId === id ? undefined : state.selectedEntryId,
    })),
  clearHistory: () => set({ entries: [], selectedEntryId: undefined }),
}));
