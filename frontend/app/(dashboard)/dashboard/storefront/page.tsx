"use client";

import { useState, useEffect } from "react";
import { useThemeStore } from "@/stores/themeStore";
import { themesApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Save, Upload, Eye, Palette } from "lucide-react";
import Link from "next/link";

export default function StorefrontCustomizationPage() {
  const { themeSettings, fetchThemeSettings } = useThemeStore();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [heroTitle, setHeroTitle] = useState("Welcome to Our Store");
  const [heroSubtitle, setHeroSubtitle] = useState(
    "Discover amazing products curated just for you"
  );
  const [primaryColor, setPrimaryColor] = useState("#FF5872");
  const [secondaryColor, setSecondaryColor] = useState("#111111");
  const [heroImage, setHeroImage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      await fetchThemeSettings();
      
      // Load from theme settings if available
      if (themeSettings) {
        setPrimaryColor(themeSettings.colors?.primary || "#FF5872");
        setSecondaryColor(themeSettings.colors?.secondary || "#111111");
        setHeroImage(themeSettings.heroImage || "");
        setHeroTitle(themeSettings.config?.heroTitle || "Welcome to Our Store");
        setHeroSubtitle(
          themeSettings.config?.heroSubtitle ||
            "Discover amazing products curated just for you"
        );
      }
    } catch (error) {
      console.error("Failed to load theme settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const response = await themesApi.uploadHeroImage(file);
      
      if (response.data.success) {
        setHeroImage(response.data.data.url);
      }
    } catch (error: any) {
      alert(error.message || "Failed to upload image");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      // Update colors
      await themesApi.updateColors({
        colors: {
          primary: primaryColor,
          secondary: secondaryColor,
        },
      });

      // Update theme settings with hero text
      await themesApi.updateSettings({
        colors: {
          primary: primaryColor,
          secondary: secondaryColor,
        },
        heroImage,
        config: {
          heroTitle,
          heroSubtitle,
        },
      });

      alert("Storefront settings saved successfully!");
      await fetchThemeSettings();
    } catch (error: any) {
      alert(error.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-gray-500">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Storefront Customization
          </h1>
          <p className="text-gray-600 mt-2">
            Customize how your store looks to customers
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" asChild>
            <Link href="/shop" target="_blank">
              <Eye className="h-4 w-4 mr-2" />
              Preview Store
            </Link>
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Settings Panel */}
        <div className="space-y-6">
          {/* Hero Section */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <Palette className="h-5 w-5 mr-2" />
              Hero Section
            </h2>

            <div className="space-y-4">
              <div>
                <Label htmlFor="heroTitle">Hero Title</Label>
                <Input
                  id="heroTitle"
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                  placeholder="Welcome to Our Store"
                />
              </div>

              <div>
                <Label htmlFor="heroSubtitle">Hero Subtitle</Label>
                <Textarea
                  id="heroSubtitle"
                  value={heroSubtitle}
                  onChange={(e) => setHeroSubtitle(e.target.value)}
                  placeholder="Discover amazing products..."
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="heroImage">Hero Background Image</Label>
                <div className="mt-2 space-y-2">
                  {heroImage && (
                    <div className="relative w-full h-32 rounded-lg overflow-hidden border">
                      <img
                        src={heroImage}
                        alt="Hero"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Input
                      id="heroImage"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      disabled={uploadingImage}
                      onClick={() =>
                        document.getElementById("heroImage")?.click()
                      }
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      {uploadingImage ? "Uploading..." : "Upload"}
                    </Button>
                  </div>
                  <p className="text-sm text-gray-500">
                    Recommended: 1920x600px, JPG or PNG
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Colors */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Brand Colors</h2>

            <div className="space-y-4">
              <div>
                <Label htmlFor="primaryColor">Primary Color</Label>
                <div className="flex gap-2 mt-2">
                  <Input
                    id="primaryColor"
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-20 h-10"
                  />
                  <Input
                    type="text"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    placeholder="#FF5872"
                    className="flex-1"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Used for buttons, links, and accents
                </p>
              </div>

              <div>
                <Label htmlFor="secondaryColor">Secondary Color</Label>
                <div className="flex gap-2 mt-2">
                  <Input
                    id="secondaryColor"
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="w-20 h-10"
                  />
                  <Input
                    type="text"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    placeholder="#111111"
                    className="flex-1"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Used for headings and text
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Preview Panel */}
        <div>
          <Card className="p-6 sticky top-6">
            <h2 className="text-xl font-semibold mb-4">Preview</h2>
            
            {/* Hero Preview */}
            <div
              className="rounded-lg overflow-hidden mb-4"
              style={{ backgroundColor: `${primaryColor}10` }}
            >
              <div className="relative h-64 flex items-center justify-center p-6">
                {heroImage && (
                  <div className="absolute inset-0">
                    <img
                      src={heroImage}
                      alt="Hero preview"
                      className="w-full h-full object-cover opacity-20"
                    />
                  </div>
                )}
                <div className="relative z-10 text-center">
                  <h3
                    className="text-2xl font-bold mb-2"
                    style={{ color: secondaryColor }}
                  >
                    {heroTitle || "Welcome to Our Store"}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {heroSubtitle || "Discover amazing products curated just for you"}
                  </p>
                  <button
                    className="mt-4 px-6 py-2 rounded-lg text-white font-medium"
                    style={{ backgroundColor: primaryColor }}
                  >
                    Shop Now
                  </button>
                </div>
              </div>
            </div>

            {/* Color Swatches */}
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">
                  Primary Color
                </p>
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-lg border-2 border-gray-200"
                    style={{ backgroundColor: primaryColor }}
                  />
                  <div>
                    <p className="text-sm font-mono">{primaryColor}</p>
                    <p className="text-xs text-gray-500">Buttons & Links</p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">
                  Secondary Color
                </p>
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-lg border-2 border-gray-200"
                    style={{ backgroundColor: secondaryColor }}
                  />
                  <div>
                    <p className="text-sm font-mono">{secondaryColor}</p>
                    <p className="text-xs text-gray-500">Headings & Text</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
