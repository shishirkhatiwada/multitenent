import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Theme, ThemeSettings } from "@/types";

interface ThemeState {
  currentTheme: Theme | null;
  themeSettings: ThemeSettings | null;
  isLoading: boolean;
  
  // Actions
  setTheme: (theme: Theme) => void;
  setThemeSettings: (settings: ThemeSettings) => void;
  fetchThemeSettings: () => Promise<void>;
  updateColors: (colors: { primary?: string; secondary?: string; accent?: string }) => void;
  updateHeroImage: (imageUrl: string) => void;
  updateCustomCSS: (css: string) => void;
  setLoading: (loading: boolean) => void;
  clearTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      currentTheme: null,
      themeSettings: null,
      isLoading: false,

      setTheme: (theme) =>
        set({
          currentTheme: theme,
        }),

      setThemeSettings: (settings) =>
        set({
          themeSettings: settings,
        }),

      fetchThemeSettings: async () => {
        try {
          set({ isLoading: true });
          const { themesApi } = await import("@/lib/api");
          const response = await themesApi.getSettings();
          if (response.data.success) {
            set({ themeSettings: response.data.data });
          }
        } catch (error) {
          console.error("Failed to fetch theme settings:", error);
        } finally {
          set({ isLoading: false });
        }
      },

      updateColors: (colors) => {
        const currentSettings = get().themeSettings;
        if (!currentSettings) return;

        set({
          themeSettings: {
            ...currentSettings,
            colors: {
              ...currentSettings.colors,
              ...colors,
            },
          },
        });
      },

      updateHeroImage: (imageUrl) => {
        const currentSettings = get().themeSettings;
        if (!currentSettings) return;

        set({
          themeSettings: {
            ...currentSettings,
            heroImage: imageUrl,
          },
        });
      },

      updateCustomCSS: (css) => {
        const currentSettings = get().themeSettings;
        if (!currentSettings) return;

        set({
          themeSettings: {
            ...currentSettings,
            customCSS: css,
          },
        });
      },

      setLoading: (loading) =>
        set({
          isLoading: loading,
        }),

      clearTheme: () =>
        set({
          currentTheme: null,
          themeSettings: null,
        }),
    }),
    {
      name: "theme-storage",
      partialize: (state) => ({
        currentTheme: state.currentTheme,
        themeSettings: state.themeSettings,
      }),
    }
  )
);
