"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useThemeStore } from "@/stores/themeStore";
import { storefrontApi, productsApi, collectionsApi } from "@/lib/api";
import type { Product, Collection } from "@/types";

export default function StorefrontHomePage() {
  const { themeSettings } = useThemeStore();
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);

  // Get theme colors or use defaults
  const primaryColor = themeSettings?.colors?.primary || "#FF5872";
  const secondaryColor = themeSettings?.colors?.secondary || "#111111";
  const heroImage = themeSettings?.heroImage || "";
  const heroTitle = themeSettings?.config?.heroTitle || "Welcome to Our Store";
  const heroSubtitle = themeSettings?.config?.heroSubtitle || "Discover amazing products curated just for you. Shop the latest trends and find your perfect match.";

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Check if user is authenticated (for localhost development)
        const isAuthenticated = typeof window !== "undefined" && localStorage.getItem("auth-storage");
        
        if (isAuthenticated) {
          // Use authenticated API (works on localhost with JWT token)
          const productsResponse = await productsApi.getAll({
            page: 1,
            limit: 8,
            status: "ACTIVE",
          });
          
          if (productsResponse.data.success && productsResponse.data.data) {
            const responseData = productsResponse.data.data;
            const productsList = responseData.products || responseData.data || [];
            setFeaturedProducts(productsList);
          }

          // Fetch collections
          try {
            const collectionsResponse = await collectionsApi.getAll();
            if (collectionsResponse.data.success && collectionsResponse.data.data) {
              setCollections(collectionsResponse.data.data || []);
            }
          } catch (error) {
            console.log("Collections not available");
          }
        } else {
          // Use storefront API (for production with subdomains)
          const productsResponse = await storefrontApi.getProducts({
            page: 1,
            limit: 8,
          });
          
          if (productsResponse.data.success && productsResponse.data.data) {
            setFeaturedProducts(productsResponse.data.data.data || []);
          }

          const collectionsResponse = await storefrontApi.getCollections();
          if (collectionsResponse.data.success && collectionsResponse.data.data) {
            setCollections(collectionsResponse.data.data || []);
          }
        }
      } catch (error) {
        console.error("Failed to fetch storefront data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section 
        className="relative h-[500px] md:h-[600px] flex items-center justify-center overflow-hidden"
        style={{
          backgroundColor: `${primaryColor}10`,
        }}
      >
        {/* Background Image */}
        {heroImage && (
          <div className="absolute inset-0 z-0">
            <Image
              src={heroImage}
              alt="Hero"
              fill
              className="object-cover opacity-20"
              priority
            />
          </div>
        )}

        {/* Hero Content */}
        <div className="relative z-10 container mx-auto px-4 text-center">
          <h1 
            className="text-4xl md:text-6xl font-bold mb-6"
            style={{ color: secondaryColor }}
          >
            {heroTitle}
          </h1>
          <p className="text-lg md:text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            {heroSubtitle}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              className="text-white"
              style={{ backgroundColor: primaryColor }}
              asChild
            >
              <Link href="/products">
                Shop Now
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              style={{ 
                borderColor: primaryColor,
                color: primaryColor,
              }}
              asChild
            >
              <Link href="/collections">
                View Collections
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 
                className="text-3xl font-bold mb-2"
                style={{ color: secondaryColor }}
              >
                Featured Products
              </h2>
              <p className="text-gray-600">
                Check out our handpicked selection of products
              </p>
            </div>
            <Button
              variant="ghost"
              style={{ color: primaryColor }}
              asChild
            >
              <Link href="/products">
                View All
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <div className="aspect-square bg-gray-200 animate-pulse" />
                  <CardContent className="p-4">
                    <div className="h-4 bg-gray-200 rounded animate-pulse mb-2" />
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : featuredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product) => (
                <Link
                  key={product.id}
                  href={`/products/${product.slug}`}
                  className="group"
                >
                  <Card className="overflow-hidden transition-shadow hover:shadow-lg">
                    {/* Product Image */}
                    <div className="relative aspect-square bg-gray-100 overflow-hidden">
                      {product.images && product.images.length > 0 ? (
                        <Image
                          src={product.images[0].url}
                          alt={product.images[0].altText || product.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <ShoppingBag className="h-16 w-16 text-gray-300" />
                        </div>
                      )}
                    </div>

                    {/* Product Info */}
                    <CardContent className="p-4">
                      <h3 
                        className="font-semibold mb-1 line-clamp-2 group-hover:text-primary transition-colors"
                        style={{ color: secondaryColor }}
                      >
                        {product.title}
                      </h3>
                      {product.variants && product.variants.length > 0 && (
                        <div className="flex items-center gap-2">
                          <p 
                            className="text-lg font-bold"
                            style={{ color: primaryColor }}
                          >
                            ${Number(product.variants[0].price).toFixed(2)}
                          </p>
                          {product.variants[0].compareAtPrice && (
                            <p className="text-sm text-gray-400 line-through">
                              ${Number(product.variants[0].compareAtPrice).toFixed(2)}
                            </p>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <ShoppingBag className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No products available yet</p>
            </div>
          )}
        </div>
      </section>

      {/* Collections Section */}
      {collections.length > 0 && (
        <section 
          className="py-16"
          style={{ backgroundColor: `${primaryColor}05` }}
        >
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 
                  className="text-3xl font-bold mb-2"
                  style={{ color: secondaryColor }}
                >
                  Shop by Collection
                </h2>
                <p className="text-gray-600">
                  Explore our curated collections
                </p>
              </div>
              <Button
                variant="ghost"
                style={{ color: primaryColor }}
                asChild
              >
                <Link href="/collections">
                  View All
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {collections.slice(0, 6).map((collection) => (
                <Link
                  key={collection.id}
                  href={`/collections/${collection.slug}`}
                  className="group"
                >
                  <Card className="overflow-hidden transition-shadow hover:shadow-lg">
                    <div 
                      className="relative h-48 flex items-center justify-center"
                      style={{ backgroundColor: `${primaryColor}15` }}
                    >
                      <h3 
                        className="text-2xl font-bold text-center px-4"
                        style={{ color: secondaryColor }}
                      >
                        {collection.name}
                      </h3>
                    </div>
                    {collection.description && (
                      <CardContent className="p-4">
                        <p className="text-sm text-gray-600 line-clamp-2">
                          {collection.description}
                        </p>
                      </CardContent>
                    )}
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Call to Action Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div 
            className="rounded-2xl p-12 text-center"
            style={{ backgroundColor: `${primaryColor}10` }}
          >
            <h2 
              className="text-3xl md:text-4xl font-bold mb-4"
              style={{ color: secondaryColor }}
            >
              Start Shopping Today
            </h2>
            <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
              Join thousands of satisfied customers and discover products you'll love
            </p>
            <Button
              size="lg"
              className="text-white"
              style={{ backgroundColor: primaryColor }}
              asChild
            >
              <Link href="/products">
                Browse Products
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
