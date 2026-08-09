import { create } from 'zustand';
import { api } from '@/lib/api';
import type { ClosetItem } from '@/store/closetStore';
import type { WeatherData, OutfitResponse } from '@/store/outfitStore';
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
  day_assigned: string | null;
  is_repeated: boolean;
  is_packed: boolean;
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
  activeTrip: TravelPlan | null;
  activePackingList: PackingListResponse | null;
  isLoadingPlans: boolean;
  isLoadingActiveTrip: boolean;
  isCreatingPlan: boolean;
  isLoadingPackingList: boolean;
  error: string | null;

  fetchPlans: () => Promise<void>;
  fetchActiveTrip: () => Promise<TravelPlan | null>;
  createPlan: (data: {
    destination: string;
    start_date: string;
    end_date: string;
    occasions: Occasion[];
  }) => Promise<TravelPlan>;
  fetchPackingList: (planId: number) => Promise<void>;
  togglePackedItem: (itemId: number, isPacked?: boolean) => Promise<void>;
  addPackingItem: (planId: number, closetItemId: number) => Promise<void>;
  deletePlan: (planId: number) => Promise<void>;
  resetActiveList: () => void;
}

export const useTravelStore = create<TravelState>((set, get) => ({
  plans: [],
  activeTrip: null,
  activePackingList: null,
  isLoadingPlans: false,
  isLoadingActiveTrip: false,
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

  fetchActiveTrip: async () => {
    set({ isLoadingActiveTrip: true });
    try {
      const res = await api.get<{ active_plan: TravelPlan | null }>('/travel/plans/active/');
      const plan = res.data.active_plan;
      set({ activeTrip: plan, isLoadingActiveTrip: false });
      if (plan) {
        get().fetchPackingList(plan.id);
      }
      return plan;
    } catch {
      set({ activeTrip: null, isLoadingActiveTrip: false });
      return null;
    }
  },

  createPlan: async (data) => {
    set({ isCreatingPlan: true, error: null });
    try {
      const res = await api.post<TravelPlan>('/travel/plans/', data);
      const newPlan = res.data;
      set((state) => ({
        plans: [newPlan, ...state.plans],
        activeTrip: newPlan,
        isCreatingPlan: false,
      }));
      get().fetchPackingList(newPlan.id);
      return newPlan;
    } catch (err: any) {
      const detail = err.response?.data?.end_date?.[0] || err.response?.data?.detail || 'Failed to create trip.';
      set({ error: detail, isCreatingPlan: false });
      throw err;
    }
  },

  deletePlan: async (planId: number) => {
    try {
      await api.delete(`/travel/plans/${planId}/`);
      set((state) => ({
        plans: state.plans.filter((p) => p.id !== planId),
        activeTrip: state.activeTrip?.id === planId ? null : state.activeTrip,
        activePackingList: state.activeTrip?.id === planId ? null : state.activePackingList,
      }));
    } catch (err: any) {
      console.error('Failed to delete travel plan:', err);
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

  togglePackedItem: async (itemId: number, isPacked?: boolean) => {
    try {
      const payload = isPacked !== undefined ? { is_packed: isPacked } : {};
      const res = await api.patch<PackingItemDetail>(`/travel/packing-items/${itemId}/`, payload);
      const updatedItem = res.data;

      // Optimistically update activePackingList state
      set((state) => {
        if (!state.activePackingList) return state;
        const updatedDays = state.activePackingList.days.map((day) => ({
          ...day,
          items: day.items.map((item) => (item.id === itemId ? updatedItem : item)),
        }));
        return {
          activePackingList: {
            ...state.activePackingList,
            days: updatedDays,
          },
        };
      });
    } catch (err: any) {
      console.error('Failed to toggle packed status:', err);
    }
  },

  addPackingItem: async (planId: number, closetItemId: number) => {
    try {
      await api.post(`/travel/plans/${planId}/packing-items/`, { closet_item_id: closetItemId });
      // Refresh packing list
      await get().fetchPackingList(planId);
    } catch (err: any) {
      console.error('Failed to add item to packing list:', err);
    }
  },

  resetActiveList: () => set({ activePackingList: null, activeTrip: null }),
}));

