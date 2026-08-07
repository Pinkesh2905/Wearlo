import { create } from 'zustand';
import { api } from '@/lib/api';
import type { ClosetItem } from '@/store/closetStore';
import type { OutfitResponse } from '@/store/outfitStore';

export interface StreakData {
  current_streak: number;
  longest_streak: number;
  last_logged_date: string | null;
}

export interface AnalyticWearItem {
  id: number;
  category: string;
  brand?: string;
  color_name?: string;
  dominant_color?: string;
  wear_count: number;
  purchase_price?: string | null;
  original_image_url?: string | null;
  processed_image_url?: string | null;
}

export interface CostPerWearItem {
  id: number;
  category: string;
  brand?: string;
  color_name?: string;
  dominant_color?: string;
  purchase_price: string;
  wear_count: number;
  cost_per_wear: number | null;
  cost_per_wear_display: string;
  original_image_url?: string | null;
  processed_image_url?: string | null;
}

export interface OutfitLogHistoryItem {
  id: number;
  outfit: OutfitResponse;
  worn_date: string;
}

interface AnalyticsState {
  streak: StreakData | null;
  wearCounts: AnalyticWearItem[];
  costPerWear: CostPerWearItem[];
  outfitHistory: OutfitLogHistoryItem[];
  favorites: OutfitResponse[];
  isLoadingStreak: boolean;
  isLoadingWearCounts: boolean;
  isLoadingCostPerWear: boolean;
  isLoadingHistory: boolean;
  isLoadingFavorites: boolean;
  error: string | null;
  fetchStreak: () => Promise<void>;
  fetchWearCounts: () => Promise<void>;
  fetchCostPerWear: () => Promise<void>;
  fetchHistory: () => Promise<void>;
  fetchFavorites: () => Promise<void>;
  toggleFavoriteInHistory: (outfitId: number) => Promise<void>;
  fetchAllAnalytics: () => Promise<void>;
}

export const useAnalyticsStore = create<AnalyticsState>((set, get) => ({
  streak: null,
  wearCounts: [],
  costPerWear: [],
  outfitHistory: [],
  favorites: [],
  isLoadingStreak: false,
  isLoadingWearCounts: false,
  isLoadingCostPerWear: false,
  isLoadingHistory: false,
  isLoadingFavorites: false,
  error: null,

  fetchStreak: async () => {
    set({ isLoadingStreak: true });
    try {
      const res = await api.get<StreakData>('/analytics/streak/');
      set({ streak: res.data, isLoadingStreak: false });
    } catch {
      set({ isLoadingStreak: false });
    }
  },

  fetchWearCounts: async () => {
    set({ isLoadingWearCounts: true });
    try {
      const res = await api.get<AnalyticWearItem[]>('/analytics/wear-counts/');
      set({ wearCounts: res.data, isLoadingWearCounts: false });
    } catch {
      set({ isLoadingWearCounts: false });
    }
  },

  fetchCostPerWear: async () => {
    set({ isLoadingCostPerWear: true });
    try {
      const res = await api.get<CostPerWearItem[]>('/analytics/cost-per-wear/');
      set({ costPerWear: res.data, isLoadingCostPerWear: false });
    } catch {
      set({ isLoadingCostPerWear: false });
    }
  },

  fetchHistory: async () => {
    set({ isLoadingHistory: true });
    try {
      const res = await api.get<OutfitLogHistoryItem[]>('/outfits/history/');
      set({ outfitHistory: res.data, isLoadingHistory: false });
    } catch {
      set({ isLoadingHistory: false });
    }
  },

  fetchFavorites: async () => {
    set({ isLoadingFavorites: true });
    try {
      const res = await api.get<OutfitResponse[]>('/outfits/favorites/');
      set({ favorites: res.data, isLoadingFavorites: false });
    } catch {
      set({ isLoadingFavorites: false });
    }
  },

  toggleFavoriteInHistory: async (outfitId: number) => {
    const { outfitHistory, favorites } = get();

    // Optimistic update for outfitHistory
    const updatedHistory = outfitHistory.map((item) => {
      if (item.outfit.id === outfitId) {
        return {
          ...item,
          outfit: {
            ...item.outfit,
            is_favorite: !item.outfit.is_favorite,
          },
        };
      }
      return item;
    });

    // Optimistic update for favorites
    const isCurrentlyFav = favorites.some((f) => f.id === outfitId);
    let updatedFavorites: OutfitResponse[];
    if (isCurrentlyFav) {
      updatedFavorites = favorites.filter((f) => f.id !== outfitId);
    } else {
      const matchInHistory = outfitHistory.find((item) => item.outfit.id === outfitId);
      if (matchInHistory) {
        updatedFavorites = [{ ...matchInHistory.outfit, is_favorite: true }, ...favorites];
      } else {
        updatedFavorites = favorites;
      }
    }

    set({ outfitHistory: updatedHistory, favorites: updatedFavorites });

    try {
      await api.patch(`/outfits/${outfitId}/favorite/`);
      // Refetch favorites to ensure accurate list
      get().fetchFavorites();
    } catch {
      // Revert on error
      set({ outfitHistory, favorites });
    }
  },

  fetchAllAnalytics: async () => {
    const { fetchStreak, fetchWearCounts, fetchCostPerWear, fetchHistory, fetchFavorites } = useAnalyticsStore.getState();
    await Promise.all([
      fetchStreak(),
      fetchWearCounts(),
      fetchCostPerWear(),
      fetchHistory(),
      fetchFavorites(),
    ]);
  },
}));
