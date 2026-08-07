import { create } from 'zustand';
import { api } from '@/lib/api';
import type { ClosetItem } from '@/store/closetStore';
import type { Occasion } from '@/lib/constants';

export interface OutfitItemResponse {
  id: number;
  closet_item: ClosetItem;
}

export interface OutfitResponse {
  id: number;
  occasion_tag: Occasion;
  generated_at: string;
  is_favorite?: boolean;
  items: OutfitItemResponse[];
}

export interface WeatherData {
  temp_celsius: number;
  feels_like_celsius: number;
  description: string;
  icon: string;
  is_rainy: boolean;
}

export interface GenerateResponse {
  outfit: OutfitResponse;
  weather: WeatherData;
}

export interface OutfitLogResponse {
  id: number;
  outfit: OutfitResponse;
  worn_date: string;
}

interface OutfitState {
  currentOutfit: OutfitResponse | null;
  weather: WeatherData | null;
  selectedOccasion: Occasion;
  excludedOutfitIds: number[];
  isLoading: boolean;
  isLogging: boolean;
  isLogged: boolean;
  error: string | null;
  setOccasion: (occasion: Occasion) => void;
  generateOutfit: (lat?: number, lon?: number, planId?: number) => Promise<void>;
  regenerate: (lat?: number, lon?: number, planId?: number) => Promise<void>;
  logAsWorn: () => Promise<void>;
  toggleFavorite: (outfitId?: number) => Promise<void>;
  reset: () => void;
}

export const useOutfitStore = create<OutfitState>((set, get) => ({
  currentOutfit: null,
  weather: null,
  selectedOccasion: 'Casual',
  excludedOutfitIds: [],
  isLoading: false,
  isLogging: false,
  isLogged: false,
  error: null,

  setOccasion: (occasion) => {
    set({ selectedOccasion: occasion, currentOutfit: null, weather: null, excludedOutfitIds: [], isLogged: false, error: null });
  },

  generateOutfit: async (lat?: number, lon?: number, planId?: number) => {
    const { selectedOccasion } = get();
    set({ isLoading: true, error: null, isLogged: false });

    try {
      const params = new URLSearchParams({ occasion: selectedOccasion });
      if (lat !== undefined && lon !== undefined) {
        params.append('lat', lat.toString());
        params.append('lon', lon.toString());
      }

      const endpoint = planId
        ? `/travel/plans/${planId}/outfit/?${params.toString()}`
        : `/outfits/generate/?${params.toString()}`;

      const response = await api.get<GenerateResponse>(endpoint);
      set({
        currentOutfit: response.data.outfit,
        weather: response.data.weather,
        excludedOutfitIds: [],
        isLoading: false,
      });
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { detail?: string }; status?: number } };
      const detail = errorObj.response?.data?.detail || 'Failed to generate outfit.';
      set({ error: detail, isLoading: false });
    }
  },

  regenerate: async (lat?: number, lon?: number, planId?: number) => {
    const { selectedOccasion, currentOutfit, excludedOutfitIds } = get();
    set({ isLoading: true, error: null, isLogged: false });

    const newExcludes = currentOutfit
      ? [...excludedOutfitIds, currentOutfit.id]
      : excludedOutfitIds;

    try {
      const params = new URLSearchParams({ occasion: selectedOccasion });
      if (lat !== undefined && lon !== undefined) {
        params.append('lat', lat.toString());
        params.append('lon', lon.toString());
      }
      if (newExcludes.length > 0) {
        params.append('exclude', newExcludes.join(','));
      }

      const endpoint = planId
        ? `/travel/plans/${planId}/outfit/?${params.toString()}`
        : `/outfits/generate/?${params.toString()}`;

      const response = await api.get<GenerateResponse>(endpoint);
      set({
        currentOutfit: response.data.outfit,
        weather: response.data.weather,
        excludedOutfitIds: newExcludes,
        isLoading: false,
      });
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { detail?: string }; status?: number } };
      const detail = errorObj.response?.data?.detail || 'Failed to regenerate outfit.';
      set({ error: detail, isLoading: false });
    }
  },

  logAsWorn: async () => {
    const { currentOutfit } = get();
    if (!currentOutfit) return;
    set({ isLogging: true, error: null });

    try {
      await api.post(`/outfits/${currentOutfit.id}/log/`);
      set({ isLogging: false, isLogged: true });
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { detail?: string } } };
      const detail = errorObj.response?.data?.detail || 'Failed to log outfit.';
      set({ error: detail, isLogging: false });
    }
  },

  toggleFavorite: async (outfitId?: number) => {
    const { currentOutfit } = get();
    const id = outfitId || currentOutfit?.id;
    if (!id) return;

    // Optimistic update
    if (currentOutfit && currentOutfit.id === id) {
      set({
        currentOutfit: {
          ...currentOutfit,
          is_favorite: !currentOutfit.is_favorite,
        },
      });
    }

    try {
      const res = await api.patch<OutfitResponse>(`/outfits/${id}/favorite/`);
      if (get().currentOutfit?.id === id) {
        set({
          currentOutfit: {
            ...get().currentOutfit!,
            is_favorite: res.data.is_favorite,
          },
        });
      }
    } catch {
      // Revert optimistic update on error
      if (get().currentOutfit?.id === id && currentOutfit) {
        set({ currentOutfit });
      }
    }
  },

  reset: () => {
    set({
      currentOutfit: null,
      weather: null,
      excludedOutfitIds: [],
      isLoading: false,
      isLogging: false,
      isLogged: false,
      error: null,
    });
  },
}));
