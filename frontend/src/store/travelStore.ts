import { create } from 'zustand';
import { api } from '@/lib/api';
import type { ClosetItem } from '@/store/closetStore';
import type { WeatherData } from '@/store/outfitStore';
import type { Occasion } from '@/lib/constants';

export interface TravelPlan {
  id: number;
  destination: string;
  start_date: string;
  end_date: string;
  occasions: Occasion[];
  created_at: string;
  updated_at: string;
}

export interface PackingItemDetail {
  id: number;
  closet_item: ClosetItem;
  day_assigned: string;
  is_repeated: boolean;
}

export interface PackingDay {
  date: string;
  occasion: Occasion;
  weather: WeatherData;
  is_repeated: boolean;
  items: PackingItemDetail[];
}

export interface PackingListResponse {
  travel_plan_id: number;
  destination: string;
  start_date: string;
  end_date: string;
  occasions: Occasion[];
  has_repeats: boolean;
  days: PackingDay[];
}

interface TravelState {
  plans: TravelPlan[];
  activePackingList: PackingListResponse | null;
  isLoadingPlans: boolean;
  isCreatingPlan: boolean;
  isLoadingPackingList: boolean;
  error: string | null;

  fetchPlans: () => Promise<void>;
  createPlan: (data: {
    destination: string;
    start_date: string;
    end_date: string;
    occasions: Occasion[];
  }) => Promise<TravelPlan>;
  fetchPackingList: (planId: number) => Promise<void>;
  resetActiveList: () => void;
}

export const useTravelStore = create<TravelState>((set) => ({
  plans: [],
  activePackingList: null,
  isLoadingPlans: false,
  isCreatingPlan: false,
  isLoadingPackingList: false,
  error: null,

  fetchPlans: async () => {
    set({ isLoadingPlans: true, error: null });
    try {
      const res = await api.get<TravelPlan[]>('/travel/plans/');
      set({ plans: res.data, isLoadingPlans: false });
    } catch {
      set({ isLoadingPlans: false, error: 'Failed to fetch travel plans.' });
    }
  },

  createPlan: async (data) => {
    set({ isCreatingPlan: true, error: null });
    try {
      const res = await api.post<TravelPlan>('/travel/plans/', data);
      const newPlan = res.data;
      set((state) => ({
        plans: [newPlan, ...state.plans],
        isCreatingPlan: false,
      }));
      return newPlan;
    } catch (err: any) {
      const detail = err.response?.data?.end_date?.[0] || err.response?.data?.detail || 'Failed to create trip.';
      set({ error: detail, isCreatingPlan: false });
      throw err;
    }
  },

  fetchPackingList: async (planId: number) => {
    set({ isLoadingPackingList: true, error: null });
    try {
      const res = await api.get<PackingListResponse>(`/travel/plans/${planId}/packing-list/`);
      set({ activePackingList: res.data, isLoadingPackingList: false });
    } catch {
      set({ isLoadingPackingList: false, error: 'Failed to generate packing list.' });
    }
  },

  resetActiveList: () => set({ activePackingList: null }),
}));
