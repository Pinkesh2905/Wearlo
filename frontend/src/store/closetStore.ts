import { create } from 'zustand';
import { api } from '@/lib/api';

export interface ClosetItem {
  id: number;
  category: string;
  original_image_url: string;
  processed_image_url?: string;
  dominant_color: string;
  color_name: string;
  purchase_price?: string;
  brand?: string;
  season_tags: string[];
  occasion_tags?: string[];
  ai_suggested_category?: string | null;
  ai_suggested_occasions?: string[] | null;
  processing_status: 'pending' | 'processing' | 'completed' | 'failed';
  wear_count: number;
  cost_per_wear?: number | null;
  cost_per_wear_display?: string | null;
  created_at: string;
  updated_at: string;
}

interface ClosetFilters {
  category: string;
  color_name: string;
  search: string;
}

interface ClosetState {
  items: ClosetItem[];
  isLoading: boolean;
  error: string | null;
  filters: ClosetFilters;
  setCategoryFilter: (category: string) => void;
  setColorFilter: (color: string) => void;
  setSearchFilter: (search: string) => void;
  fetchItems: () => Promise<void>;
  uploadItem: (formData: FormData) => Promise<ClosetItem>;
  updateItem: (id: number, data: Partial<ClosetItem>) => Promise<void>;
  deleteItem: (id: number) => Promise<void>;
}

export const useClosetStore = create<ClosetState>((set, get) => ({
  items: [],
  isLoading: false,
  error: null,
  filters: {
    category: '',
    color_name: '',
    search: '',
  },

  setCategoryFilter: (category) => {
    set((state) => ({ filters: { ...state.filters, category } }));
    get().fetchItems();
  },

  setColorFilter: (color_name) => {
    set((state) => ({ filters: { ...state.filters, color_name } }));
    get().fetchItems();
  },

  setSearchFilter: (search) => {
    set((state) => ({ filters: { ...state.filters, search } }));
    get().fetchItems();
  },

  fetchItems: async () => {
    set({ isLoading: true, error: null });
    try {
      const { category, color_name, search } = get().filters;
      const params = new URLSearchParams();
      if (category) params.append('category', category);
      if (color_name) params.append('color_name', color_name);
      if (search) params.append('search', search);

      const response = await api.get<ClosetItem[]>(`/closet/items/?${params.toString()}`);
      set({ items: response.data, isLoading: false });
    } catch (err: any) {
      set({
        error: err.response?.data?.detail || 'Failed to load closet items.',
        isLoading: false,
      });
    }
  },

  uploadItem: async (formData: FormData) => {
    const response = await api.post<ClosetItem>('/closet/items/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    const newItem = response.data;
    set((state) => ({ items: [newItem, ...state.items] }));
    return newItem;
  },

  updateItem: async (id: number, data: Partial<ClosetItem>) => {
    const response = await api.patch<ClosetItem>(`/closet/items/${id}/`, data);
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? { ...item, ...response.data } : item)),
    }));
  },

  deleteItem: async (id: number) => {
    await api.delete(`/closet/items/${id}/`);
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    }));
  },
}));
