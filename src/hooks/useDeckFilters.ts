import { create } from 'zustand';

import { EMPTY_DECK_FILTERS, type DeckFilters } from '../types/domain';

// Local UI state (Zustand): the active Discover filters. The deck query key
// includes these, so changing a filter refetches the deck (DOCS §12).
type DeckFiltersState = {
  filters: DeckFilters;
  setFilters: (patch: Partial<DeckFilters>) => void;
  reset: () => void;
};

export const useDeckFilters = create<DeckFiltersState>((set) => ({
  filters: EMPTY_DECK_FILTERS,
  setFilters: (patch) => set((state) => ({ filters: { ...state.filters, ...patch } })),
  reset: () => set({ filters: EMPTY_DECK_FILTERS }),
}));
