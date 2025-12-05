"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Palette, 
  Upload, 
  Check, 
  Loader2, 
  Image as ImageIcon,
  Code,
  Save,
  Eye
} from "lucide-react";
import { themesApi } from "@/lib/api";

interface Theme {
  id: string;
  name: string;
  description: string;
  previewUrl?: string;
  isDefault: boolean;
  config: any;
}

interface ThemeSettings {
  id: string;
  storeId: string;
  heroImage?: string;
  colors: {
    primary?: string;
    secondary?: string;
    accent?: string;
    background?: string;
    text?: string;
  };
  customCSS?: string;
  config: any;
  store: {
    theme?: Theme;
  };
}

export default function ThemesPage() {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [currentSettings, setCurrentSettings] = useState<ThemeSettings | null>(null);
  const [selectedThemeId, setSelectedThemeId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [applyingTheme, setApplyingTheme] = useState<string | null>(null);
  
  // Form state
  const [heroImageFile, setHeroImageFile] = useState<File | null>(null);
  const [heroImagePreview, setHeroImagePreview] = useState<string>("");
  const [colors, setColors] = useState({
    primary: "#000000",
    secondary: "#ffffff",
    accent: "#3b82f6",
    background: "#ffffff",
    text: "#000000"
  });
  const [customCSS, setCustomCSS] = useState("");

  // Load themes and current settings
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load available themes
      const themesResponse = await themesApi.getAll();
      if (themesResponse.data.success) {
        setThemes(themesResponse.data.data);
      }

      // Load current theme settings
      const settingsResponse = await themesApi.getSettings();
      if (settingsResponse.data.success) {
        const settings = settingsResponse.data.data;
        setCurrentSettings(settings);
        setSelectedThemeId(settings.store.theme?.id || "");
        setHeroImagePreview(settings.heroImage || "");
        setColors({
          primary: settings.colors?.primary || "#000000",
          secondary: settings.colors?.secondary || "#ffffff",
          accent: settings.colors?.accent || "#3b82f6",
          background: settings.colors?.background || "#ffffff",
          text: settings.colors?.text || "#000000"
        });
        setCustomCSS(settings.customCSS || "");
      }
    } catch (error: any) {
      console.error("Error loading theme data:", error);
      alert(error.message || "Failed to load theme data");
    } finally {
      setLoading(false);
    }
  };

  const handleThemeSelect = async (themeId: string) => {
    try {
      setApplyingTheme(themeId);
      await themesApi.apply(themeId);
      setSelectedThemeId(themeId);
      alert("Theme applied successfully");
      await loadData(); // Reload to get updated settings
    } catch (error: any) {
      console.error("Error applying theme:", error);
      alert(error.message || "Failed to apply theme");
    } finally {
      setApplyingTheme(null);
    }
  };

  const handleHeroImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setHeroImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setHeroImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleColorChange = (colorKey: string, value: string) => {
    setColors(prev => ({
      ...prev,
      [colorKey]: value
    }));
  };

  const handleSaveSettings = async () => {
    try {
      setSaving(true);

      // Upload hero image if changed
      if (heroImageFile) {
        const uploadResponse = await themesApi.uploadHeroImage(heroImageFile);
        if (uploadResponse.data.success) {
          console.log("Hero image uploaded successfully");
        }
      }

      // Update colors
      await themesApi.updateColors({ colors });
      
      // Update custom CSS
      if (customCSS !== currentSettings?.customCSS) {
        await themesApi.updateCustomCSS(customCSS);
      }

      alert("Theme settings saved successfully");
      await loadData(); // Reload to get updated settings
    } catch (error: any) {
      console.error("Error saving theme settings:", error);
      alert(error.message || "Failed to save theme settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Theme Customization</h1>
          <p className="text-gray-600 mt-2">
            Customize your storefront appearance and branding
          </p>
        </div>
        <Button
          onClick={handleSaveSettings}
          disabled={saving}
          className="flex items-center gap-2"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>

      {/* Theme Selection */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Palette className="h-5 w-5 text-gray-700" />
          <h2 className="text-xl font-semibold text-gray-900">Select Theme</h2>
        </div>
        <p className="text-sm text-gray-600 mb-6">
          Choose a theme that best represents your brand
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {themes?.map((theme) => (
            <div
              key={theme.id}
              className={`relative border-2 rounded-lg p-4 cursor-pointer transition-all ${
                selectedThemeId === theme.id
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
              onClick={() => handleThemeSelect(theme.id)}
            >
              {applyingTheme === theme.id && (
                <div className="absolute inset-0 bg-white/80 flex items-center justify-center rounded-lg">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
                </div>
              )}
              
              {selectedThemeId === theme.id && (
                <div className="absolute top-2 right-2 bg-blue-500 text-white rounded-full p-1">
                  <Check className="h-4 w-4" />
                </div>
              )}

              <div className="aspect-video bg-gray-100 rounded mb-3 flex items-center justify-center">
                {theme.previewUrl ? (
                  <img
                    src={theme.previewUrl}
                    alt={theme.name}
                    className="w-full h-full object-cover rounded"
                  />
                ) : (
                  <Eye className="h-8 w-8 text-gray-400" />
                )}
              </div>

              <h3 className="font-semibold text-gray-900 mb-1">{theme.name}</h3>
              <p className="text-sm text-gray-600">{theme.description}</p>
              {theme.isDefault && (
                <span className="inline-block mt-2 text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                  Default
                </span>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Hero Image Upload */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <ImageIcon className="h-5 w-5 text-gray-700" />
          <h2 className="text-xl font-semibold text-gray-900">Hero Image</h2>
        </div>
        <p className="text-sm text-gray-600 mb-6">
          Upload a hero image for your storefront homepage
        </p>

        <div className="space-y-4">
          {heroImagePreview && (
            <div className="relative w-full h-64 bg-gray-100 rounded-lg overflow-hidden">
              <img
                src={heroImagePreview}
                alt="Hero preview"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="flex items-center gap-4">
            <Label
              htmlFor="hero-image"
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer transition-colors"
            >
              <Upload className="h-4 w-4" />
              Choose Image
            </Label>
            <Input
              id="hero-image"
              type="file"
              accept="image/*"
              onChange={handleHeroImageChange}
              className="hidden"
            />
            <span className="text-sm text-gray-600">
              {heroImageFile ? heroImageFile.name : "No file chosen"}
            </span>
          </div>
          <p className="text-xs text-gray-500">
            Recommended size: 1920x600px. Max file size: 5MB
          </p>
        </div>
      </Card>

      {/* Color Customization */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Palette className="h-5 w-5 text-gray-700" />
          <h2 className="text-xl font-semibold text-gray-900">Color Palette</h2>
        </div>
        <p className="text-sm text-gray-600 mb-6">
          Customize your brand colors
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.entries(colors).map(([key, value]) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={`color-${key}`} className="capitalize">
                {key} Color
              </Label>
              <div className="flex items-center gap-3">
                <Input
                  id={`color-${key}`}
                  type="color"
                  value={value}
                  onChange={(e) => handleColorChange(key, e.target.value)}
                  className="w-20 h-10 cursor-pointer"
                />
                <Input
                  type="text"
                  value={value}
                  onChange={(e) => handleColorChange(key, e.target.value)}
                  className="flex-1"
                  placeholder="#000000"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Color Preview */}
        <div className="mt-6 p-4 border rounded-lg">
          <p className="text-sm font-medium text-gray-700 mb-3">Preview</p>
          <div className="flex gap-2">
            {Object.entries(colors).map(([key, value]) => (
              <div key={key} className="flex-1">
                <div
                  className="h-16 rounded border"
                  style={{ backgroundColor: value }}
                />
                <p className="text-xs text-gray-600 mt-1 capitalize">{key}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Custom CSS */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Code className="h-5 w-5 text-gray-700" />
          <h2 className="text-xl font-semibold text-gray-900">Custom CSS</h2>
        </div>
        <p className="text-sm text-gray-600 mb-6">
          Add custom CSS to further customize your storefront
        </p>

        <div className="space-y-2">
          <Label htmlFor="custom-css">CSS Code</Label>
          <textarea
            id="custom-css"
            value={customCSS}
            onChange={(e) => setCustomCSS(e.target.value)}
            className="w-full h-64 p-4 font-mono text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="/* Add your custom CSS here */
.custom-class {
  color: #000;
}"
          />
          <p className="text-xs text-gray-500">
            Advanced users only. Invalid CSS may break your storefront.
          </p>
        </div>
      </Card>

      {/* Save Button (Bottom) */}
      <div className="flex justify-end">
        <Button
          onClick={handleSaveSettings}
          disabled={saving}
          size="lg"
          className="flex items-center gap-2"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving Changes...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save All Changes
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
