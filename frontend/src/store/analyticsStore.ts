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
  isLoadingStreak: boolean;
  isLoadingWearCounts: boolean;
  isLoadingCostPerWear: boolean;
  isLoadingHistory: boolean;
  error: string | null;
  fetchStreak: () => Promise<void>;
  fetchWearCounts: () => Promise<void>;
  fetchCostPerWear: () => Promise<void>;
  fetchHistory: () => Promise<void>;
  fetchAllAnalytics: () => Promise<void>;
}

export const useAnalyticsStore = create<AnalyticsState>((set) => ({
  streak: null,
  wearCounts: [],
  costPerWear: [],
  outfitHistory: [],
  isLoadingStreak: false,
  isLoadingWearCounts: false,
  isLoadingCostPerWear: false,
  isLoadingHistory: false,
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

  fetchAllAnalytics: async () => {
    const { fetchStreak, fetchWearCounts, fetchCostPerWear, fetchHistory } = useAnalyticsStore.getState();
    await Promise.all([
      fetchStreak(),
      fetchWearCounts(),
      fetchCostPerWear(),
      fetchHistory(),
    ]);
  },
}));
