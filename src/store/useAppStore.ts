import { create } from 'zustand';
import { unwrap } from '../utils/api';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
}

interface AppState {
  hijriDate: any;
  fetchHijriDate: () => Promise<void>;

  settings: any[];
  fetchSettings: () => Promise<void>;
  refreshSettings: () => Promise<void>;

  dashboardStats: any;
  fetchDashboardStats: () => Promise<void>;

  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: any;
  performSearch: (query: string) => Promise<void>;

  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

let toastCounter = 0;

export const useAppStore = create<AppState>((set, get) => ({
  hijriDate: null,
  fetchHijriDate: async () => {
    try {
      if (!window.electronAPI) return;
      const res = await window.electronAPI.hijri.getCurrentDate();
      const data = unwrap(res);
      if (data) set({ hijriDate: data });
    } catch (e) { console.error('Hijri fetch error:', e); }
  },

  settings: [],
  fetchSettings: async () => {
    try {
      if (!window.electronAPI) return;
      const res = await window.electronAPI.settings.getAll();
      const data = unwrap(res, []);
      set({ settings: Array.isArray(data) ? data : [] });
    } catch (e) { console.error('Settings fetch error:', e); }
  },
  refreshSettings: async () => {
    try {
      if (!window.electronAPI) return;
      const res = await window.electronAPI.settings.getAll();
      const data = unwrap(res, []);
      set({ settings: Array.isArray(data) ? data : [] });
    } catch (e) { console.error('Settings refresh error:', e); }
  },

  dashboardStats: null,
  fetchDashboardStats: async () => {
    try {
      if (!window.electronAPI) return;
      const res = await window.electronAPI.dashboard.getStats();
      const data = unwrap(res);
      if (data) set({ dashboardStats: data });
    } catch (e) { console.error('Dashboard stats error:', e); }
  },

  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  searchQuery: '',
  setSearchQuery: (query) => set({ searchQuery: query }),
  searchResults: null,
  performSearch: async (query) => {
    if (!query || query.trim().length < 2) { set({ searchResults: null }); return; }
    try {
      if (!window.electronAPI) return;
      const res = await window.electronAPI.search(query);
      const data = unwrap(res);
      if (data) set({ searchResults: data });
    } catch (e) { console.error('Search error:', e); }
  },

  toasts: [],
  addToast: (toast) => {
    const id = `toast-${++toastCounter}`;
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    setTimeout(() => get().removeToast(id), 4000);
  },
  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
