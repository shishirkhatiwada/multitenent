"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Package } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { storefrontApi } from "@/lib/api";
import { useThemeStore } from "@/stores/themeStore";
import type { Collection } from "@/types";

export default function CollectionsPage() {
  const { themeSettings } = useThemeStore();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);

  const primaryColor = themeSettings?.colors?.primary || "#FF5872";
  const secondaryColor = themeSettings?.colors?.secondary || "#111111";

  useEffect(() => {
    const fetchCollections = async () => {
      try {
        setLoading(true);
        const response = await storefrontApi.getCollections();
        if (response.data.success && response.data.data) {
          setCollections(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch collections:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCollections();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1
            className="text-4xl font-bold mb-2"
            style={{ color: secondaryColor }}
          >
            Collections
          </h1>
          <p className="text-gray-600">
            Browse our curated product collections
          </p>
        </div>

        {/* Collections Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <div className="h-48 bg-gray-200 animate-pulse" />
                <CardContent className="p-6">
                  <div className="h-6 bg-gray-200 rounded animate-pulse mb-2" />
                  <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : collections.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {collections.map((collection) => {
              // Get first product image as collection thumbnail
              const thumbnailImage = collection.products?.[0]?.product?.images?.[0]?.url;
              const productCount = collection._count?.products || collection.products?.length || 0;
              
              return (
                <Link
                  key={collection.id}
                  href={`/collections/${collection.slug}`}
                  className="group"
                >
                  <Card className="overflow-hidden transition-all hover:shadow-2xl hover:-translate-y-1 h-full border-2 border-transparent hover:border-opacity-20"
                    style={{
                      ['--hover-border-color' as any]: primaryColor,
                    }}
                  >
                    {/* Collection Image */}
                    <div className="relative h-64 overflow-hidden">
                      {thumbnailImage ? (
                        <>
                          <img
                            src={thumbnailImage}
                            alt={collection.name}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                        </>
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center transition-colors"
                          style={{
                            background: `linear-gradient(135deg, ${primaryColor}15 0%, ${primaryColor}30 100%)`,
                          }}
                        >
                          <Package
                            className="h-24 w-24 transition-transform group-hover:scale-110 group-hover:rotate-12 duration-500"
                            style={{ color: primaryColor, opacity: 0.6 }}
                          />
                        </div>
                      )}
                      
                      {/* Product Count Badge */}
                      {productCount > 0 && (
                        <div 
                          className="absolute top-4 right-4 px-3 py-1.5 rounded-full text-white text-sm font-semibold shadow-lg backdrop-blur-sm"
                          style={{ backgroundColor: `${primaryColor}dd` }}
                        >
                          {productCount} {productCount === 1 ? 'item' : 'items'}
                        </div>
                      )}
                      
                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
                    </div>

                    {/* Collection Info */}
                    <CardContent className="p-6">
                      <h3
                        className="text-xl font-bold mb-2 transition-colors line-clamp-1"
                        style={{ 
                          color: secondaryColor,
                        }}
                      >
                        {collection.name}
                      </h3>
                      {collection.description && (
                        <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                          {collection.description}
                        </p>
                      )}
                      <div 
                        className="inline-flex items-center text-sm font-medium group-hover:gap-2 transition-all"
                        style={{ color: primaryColor }}
                      >
                        <span>Explore Collection</span>
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16">
            <Package className="h-20 w-20 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              No collections yet
            </h3>
            <p className="text-gray-500">
              Check back later for curated product collections
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
