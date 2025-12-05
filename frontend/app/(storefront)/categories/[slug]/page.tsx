"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag, ArrowLeft, SlidersHorizontal, X, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { storefrontApi } from "@/lib/api";
import { useThemeStore } from "@/stores/themeStore";
import type { Category, Product } from "@/types";

export default function CategoryPage() {
  const params = useParams();
  const slug = params.slug as string;
  const { themeSettings } = useThemeStore();
  
  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filter states
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("featured");
  const [showFilters, setShowFilters] = useState(false);

  const primaryColor = themeSettings?.colors?.primary || "#FF5872";
  const secondaryColor = themeSettings?.colors?.secondary || "#111111";

  // Fetch all categories for hierarchy display
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await storefrontApi.getCategories();
        if (response.data.success && response.data.data) {
          setAllCategories(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      }
    };

    fetchCategories();
  }, []);

  // Fetch category and products
  useEffect(() => {
    const fetchCategoryData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Find category by slug
        const categoriesResponse = await storefrontApi.getCategories();
        if (categoriesResponse.data.success && categoriesResponse.data.data) {
          const categories = categoriesResponse.data.data;
          const foundCategory = categories.find((c: Category) => c.slug === slug);
          
          if (!foundCategory) {
            setError("Category not found");
            setLoading(false);
            return;
          }

          setCategory(foundCategory);

          // Fetch products for this category
          const productsResponse = await storefrontApi.getProducts({
            category: foundCategory.id,
            limit: 100, // Get all products for client-side filtering
          });

          if (productsResponse.data.success && productsResponse.data.data) {
            const productsData = productsResponse.data.data;
            setProducts(productsData.data || []);
          }
        }
      } catch (err: any) {
        console.error("Failed to fetch category:", err);
        setError(err.message || "Failed to load category");
      } finally {
        setLoading(false);
      }
    };

    if (slug) {
      fetchCategoryData();
    }
  }, [slug]);

  // Build category hierarchy breadcrumb
  const getCategoryHierarchy = (cat: Category | null): Category[] => {
    if (!cat) return [];
    
    const hierarchy: Category[] = [cat];
    let currentCat = cat;
    
    while (currentCat.parentId) {
      const parent = allCategories.find((c) => c.id === currentCat.parentId);
      if (parent) {
        hierarchy.unshift(parent);
        currentCat = parent;
      } else {
        break;
      }
    }
    
    return hierarchy;
  };

  // Get child categories
  const getChildCategories = (categoryId: string): Category[] => {
    return allCategories.filter((c) => c.parentId === categoryId);
  };

  // Apply filters and sorting
  const filteredAndSortedProducts = () => {
    let filtered = [...products];

    // Price filtering
    if (minPrice) {
      const min = parseFloat(minPrice);
      filtered = filtered.filter(
        (p) => p.variants && p.variants.some((v) => v.price >= min)
      );
    }

    if (maxPrice) {
      const max = parseFloat(maxPrice);
      filtered = filtered.filter(
        (p) => p.variants && p.variants.some((v) => v.price <= max)
      );
    }

    // Sorting
    switch (sortBy) {
      case "price-asc":
        filtered.sort((a, b) => {
          const priceA = a.variants?.[0]?.price || 0;
          const priceB = b.variants?.[0]?.price || 0;
          return priceA - priceB;
        });
        break;
      case "price-desc":
        filtered.sort((a, b) => {
          const priceA = a.variants?.[0]?.price || 0;
          const priceB = b.variants?.[0]?.price || 0;
          return priceB - priceA;
        });
        break;
      case "name-asc":
        filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case "name-desc":
        filtered.sort((a, b) => b.title.localeCompare(a.title));
        break;
      case "newest":
        filtered.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        break;
      default:
        // featured - keep original order
        break;
    }

    return filtered;
  };

  const clearFilters = () => {
    setMinPrice("");
    setMaxPrice("");
    setSortBy("featured");
  };

  const hasActiveFilters = minPrice || maxPrice || sortBy !== "featured";
  const displayProducts = filteredAndSortedProducts();
  const hierarchy = getCategoryHierarchy(category);
  const childCategories = category ? getChildCategories(category.id) : [];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="h-8 bg-gray-200 rounded animate-pulse w-48 mb-4" />
          <div className="h-4 bg-gray-200 rounded animate-pulse w-96 mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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
        </div>
      </div>
    );
  }

  if (error || !category) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-16">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Category Not Found
            </h1>
            <p className="text-gray-600 mb-8">
              {error || "The category you're looking for doesn't exist."}
            </p>
            <Link href="/categories">
              <Button
                style={{ backgroundColor: primaryColor }}
                className="text-white"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Categories
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <Link
          href="/categories"
          className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Categories
        </Link>

        {/* Category Hierarchy Breadcrumb */}
        {hierarchy.length > 1 && (
          <div className="flex items-center gap-2 mb-4 text-sm">
            {hierarchy.map((cat, index) => (
              <div key={cat.id} className="flex items-center gap-2">
                {index > 0 && <ChevronRight className="h-4 w-4 text-gray-400" />}
                {index < hierarchy.length - 1 ? (
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    {cat.name}
                  </Link>
                ) : (
                  <span className="font-semibold" style={{ color: primaryColor }}>
                    {cat.name}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Category Header */}
        <div className="mb-8">
          <h1
            className="text-4xl font-bold mb-2"
            style={{ color: secondaryColor }}
          >
            {category.name}
          </h1>
          {category.description && (
            <p className="text-gray-600 text-lg">{category.description}</p>
          )}
          <p className="text-sm text-gray-500 mt-2">
            {displayProducts.length} {displayProducts.length === 1 ? "product" : "products"}
          </p>
        </div>

        {/* Child Categories */}
        {childCategories.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4" style={{ color: secondaryColor }}>
              Subcategories
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {childCategories.map((child) => (
                <Link
                  key={child.id}
                  href={`/categories/${child.slug}`}
                  className="group"
                >
                  <Card className="overflow-hidden transition-shadow hover:shadow-md">
                    <CardContent className="p-4 text-center">
                      <p className="font-medium text-sm group-hover:text-primary transition-colors">
                        {child.name}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Filters and Sorting */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 w-full md:w-auto">
              <Label htmlFor="sort" className="whitespace-nowrap">
                Sort by:
              </Label>
              <select
                id="sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="flex-1 md:flex-none px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="featured">Featured</option>
                <option value="newest">Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name-asc">Name: A to Z</option>
                <option value="name-desc">Name: Z to A</option>
              </select>
            </div>

            {/* Filter Toggle Button */}
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              Filters
            </Button>
          </div>

          {/* Filters Section */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Min Price Filter */}
                <div>
                  <Label htmlFor="minPrice" className="mb-2 block">
                    Min Price
                  </Label>
                  <Input
                    id="minPrice"
                    type="number"
                    placeholder="0"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    min="0"
                    step="0.01"
                  />
                </div>

                {/* Max Price Filter */}
                <div>
                  <Label htmlFor="maxPrice" className="mb-2 block">
                    Max Price
                  </Label>
                  <Input
                    id="maxPrice"
                    type="number"
                    placeholder="1000"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>

              {/* Clear Filters */}
              {hasActiveFilters && (
                <div className="mt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={clearFilters}
                    className="text-sm"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Clear all filters
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Products Grid */}
        {displayProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {displayProducts.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="group"
              >
                <Card className="overflow-hidden transition-shadow hover:shadow-lg h-full">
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

                    {/* Out of Stock Badge */}
                    {product.variants &&
                      product.variants.every((v) => v.inventory === 0) && (
                        <div className="absolute top-2 right-2 bg-red-500 text-white text-xs font-semibold px-2 py-1 rounded">
                          Out of Stock
                        </div>
                      )}

                    {/* Sale Badge */}
                    {product.variants &&
                      product.variants[0]?.compareAtPrice && (
                        <div
                          className="absolute top-2 left-2 text-white text-xs font-semibold px-2 py-1 rounded"
                          style={{ backgroundColor: primaryColor }}
                        >
                          Sale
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
                          ${product.variants[0].price.toFixed(2)}
                        </p>
                        {product.variants[0].compareAtPrice && (
                          <p className="text-sm text-gray-400 line-through">
                            ${product.variants[0].compareAtPrice.toFixed(2)}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Availability */}
                    {product.variants &&
                      product.variants.some((v) => v.inventory > 0) && (
                        <p className="text-xs text-green-600 mt-2">In Stock</p>
                      )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <ShoppingBag className="h-20 w-20 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              No products found
            </h3>
            <p className="text-gray-500 mb-4">
              {hasActiveFilters
                ? "Try adjusting your filters"
                : "This category doesn't have any products yet"}
            </p>
            {hasActiveFilters && (
              <Button
                onClick={clearFilters}
                style={{ backgroundColor: primaryColor }}
                className="text-white"
              >
                Clear Filters
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
