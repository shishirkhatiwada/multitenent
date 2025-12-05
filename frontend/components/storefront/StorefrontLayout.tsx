"use client";

import { useEffect } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ChatbotWidget } from "./ChatbotWidget";
import { useThemeStore } from "@/stores/themeStore";
import { storefrontApi } from "@/lib/api";

interface StorefrontLayoutProps {
  children: React.ReactNode;
}

export function StorefrontLayout({ children }: StorefrontLayoutProps) {
  const { themeSettings, setThemeSettings, setLoading } = useThemeStore();

  useEffect(() => {
    // Fetch theme settings on mount
    const fetchTheme = async () => {
      try {
        setLoading(true);
        const response = await storefrontApi.getTheme();
        if (response.data.success && response.data.data) {
          setThemeSettings(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch theme:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTheme();
  }, [setThemeSettings, setLoading]);

  // Apply custom CSS if available
  useEffect(() => {
    if (themeSettings?.customCSS) {
      const styleId = "custom-theme-css";
      let styleElement = document.getElementById(styleId) as HTMLStyleElement;
      
      if (!styleElement) {
        styleElement = document.createElement("style");
        styleElement.id = styleId;
        document.head.appendChild(styleElement);
      }
      
      styleElement.textContent = themeSettings.customCSS;
    }
  }, [themeSettings?.customCSS]);

  // Apply theme colors as CSS variables
  useEffect(() => {
    if (themeSettings?.colors) {
      const root = document.documentElement;
      
      if (themeSettings.colors.primary) {
        root.style.setProperty("--color-primary", themeSettings.colors.primary);
      }
      if (themeSettings.colors.secondary) {
        root.style.setProperty("--color-secondary", themeSettings.colors.secondary);
      }
      if (themeSettings.colors.accent) {
        root.style.setProperty("--color-accent", themeSettings.colors.accent);
      }
    }
  }, [themeSettings?.colors]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <ChatbotWidget />
    </div>
  );
}
