"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, ShoppingBag, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { storefrontApi, productsApi } from "@/lib/api";
import { useThemeStore } from "@/stores/themeStore";
import type { Product, Category } from "@/types";

export default function ProductsPage() {
  const { themeSettings } = useThemeStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const limit = 12;

  const primaryColor = themeSettings?.colors?.primary || "#FF5872";
  const secondaryColor = themeSettings?.colors?.secondary || "#111111";

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await storefrontApi.getCategories();
        if (response.data.success && response.data.data) {
          setCategories(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      }
    };

    fetchCategories();
  }, []);

  // Fetch products with filters
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);

        // Check if user is authenticated (for localhost development)
        const isAuthenticated = typeof window !== "undefined" && localStorage.getItem("auth-storage");

        if (isAuthenticated) {
          // Use authenticated API for localhost
          const params: any = {
            page: currentPage,
            limit,
            status: "ACTIVE",
          };

          if (selectedCategory) {
            params.category = selectedCategory;
          }

          const response = await productsApi.getAll(params);
          if (response.data.success && response.data.data) {
            const responseData = response.data.data as any;
            const productsList = responseData.products || responseData.data || [];
            const paginationData = responseData.pagination || responseData;
            
            setProducts(productsList);
            setTotalPages(paginationData.totalPages || 1);
            setHasNext(paginationData.hasNext || false);
          }
        } else {
          // Use storefront API for production
          const params: any = {
            page: currentPage,
            limit,
          };

          if (selectedCategory) {
            params.category = selectedCategory;
          }

          if (searchQuery || minPrice || maxPrice) {
            const searchParams: any = {
              q: searchQuery || "*",
            };

            if (minPrice) searchParams.minPrice = parseFloat(minPrice);
            if (maxPrice) searchParams.maxPrice = parseFloat(maxPrice);
            if (selectedCategory) searchParams.category = selectedCategory;

            const response = await storefrontApi.search(searchParams);
            if (response.data.success && response.data.data) {
              const data = response.data.data;
              setProducts(data.data || data);
              setTotalPages(Math.ceil((data.total || 0) / limit));
              setHasNext(data.hasNext || false);
            }
          } else {
            const response = await storefrontApi.getProducts(params);
            if (response.data.success && response.data.data) {
              const data = response.data.data;
              setProducts(data.data || []);
              setTotalPages(Math.ceil((data.total || 0) / limit));
              setHasNext(data.hasNext || false);
            }
          }
        }
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [currentPage, selectedCategory, searchQuery, minPrice, maxPrice]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1); // Reset to first page on new search
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("");
    setMinPrice("");
    setMaxPrice("");
    setCurrentPage(1);
  };

  const hasActiveFilters = searchQuery || selectedCategory || minPrice || maxPrice;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 
            className="text-4xl font-bold mb-2"
            style={{ color: secondaryColor }}
          >
            All Products
          </h1>
          <p className="text-gray-600">
            Browse our complete collection
          </p>
        </div>

        {/* Search and Filter Bar */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
            {/* Search Input */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Filter Toggle Button (Mobile) */}
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="md:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              Filters
            </Button>

            {/* Search Button */}
            <Button
              type="submit"
              style={{ backgroundColor: primaryColor }}
              className="text-white"
            >
              Search
            </Button>
          </form>

          {/* Filters Section */}
          <div className={`mt-4 pt-4 border-t ${showFilters ? 'block' : 'hidden md:block'}`}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Category Filter */}
              <div>
                <Label htmlFor="category" className="mb-2 block">Category</Label>
                <select
                  id="category"
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">All Categories</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Min Price Filter */}
              <div>
                <Label htmlFor="minPrice" className="mb-2 block">Min Price</Label>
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
                <Label htmlFor="maxPrice" className="mb-2 block">Max Price</Label>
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
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(12)].map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <div className="aspect-square bg-gray-200 animate-pulse" />
                <CardContent className="p-4">
                  <div className="h-4 bg-gray-200 rounded animate-pulse mb-2" />
                  <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : products.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product) => (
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
                      {product.variants && product.variants.every(v => v.inventory === 0) && (
                        <div className="absolute top-2 right-2 bg-red-500 text-white text-xs font-semibold px-2 py-1 rounded">
                          Out of Stock
                        </div>
                      )}

                      {/* Sale Badge */}
                      {product.variants && product.variants[0]?.compareAtPrice && (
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
                      
                      {product.category && (
                        <p className="text-xs text-gray-500 mb-2">
                          {product.category.name}
                        </p>
                      )}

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

                      {/* Availability */}
                      {product.variants && product.variants.some(v => v.inventory > 0) && (
                        <p className="text-xs text-green-600 mt-2">
                          In Stock
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex justify-center items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>

                <div className="flex items-center gap-2">
                  {[...Array(Math.min(5, totalPages))].map((_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }

                    return (
                      <Button
                        key={i}
                        variant={currentPage === pageNum ? "default" : "outline"}
                        onClick={() => setCurrentPage(pageNum)}
                        style={
                          currentPage === pageNum
                            ? { backgroundColor: primaryColor, color: "white" }
                            : {}
                        }
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>

                <Button
                  variant="outline"
                  onClick={() => setCurrentPage((prev) => prev + 1)}
                  disabled={!hasNext}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-16">
            <ShoppingBag className="h-20 w-20 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              No products found
            </h3>
            <p className="text-gray-500 mb-4">
              {hasActiveFilters
                ? "Try adjusting your filters or search query"
                : "Check back later for new products"}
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
