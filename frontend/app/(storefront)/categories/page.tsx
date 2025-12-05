"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FolderOpen, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { storefrontApi } from "@/lib/api";
import { useThemeStore } from "@/stores/themeStore";
import type { Category } from "@/types";

export default function CategoriesPage() {
  const { themeSettings } = useThemeStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const primaryColor = themeSettings?.colors?.primary || "#FF5872";
  const secondaryColor = themeSettings?.colors?.secondary || "#111111";

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const response = await storefrontApi.getCategories();
        if (response.data.success && response.data.data) {
          setCategories(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  // Get root categories (no parent)
  const rootCategories = categories.filter((cat) => !cat.parentId);

  // Get child categories for a parent
  const getChildCategories = (parentId: string): Category[] => {
    return categories.filter((cat) => cat.parentId === parentId);
  };

  // Render category with children
  const renderCategory = (category: Category, level: number = 0) => {
    const children = getChildCategories(category.id);
    const hasChildren = children.length > 0;

    return (
      <div key={category.id} className={level > 0 ? "ml-6 mt-2" : ""}>
        <Link href={`/categories/${category.slug}`} className="group">
          <Card className="overflow-hidden transition-shadow hover:shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FolderOpen
                    className="h-5 w-5 flex-shrink-0"
                    style={{ color: primaryColor }}
                  />
                  <div>
                    <h3
                      className="font-semibold group-hover:text-primary transition-colors"
                      style={{ color: secondaryColor }}
                    >
                      {category.name}
                    </h3>
                    {category.description && (
                      <p className="text-sm text-gray-600 mt-1 line-clamp-1">
                        {category.description}
                      </p>
                    )}
                  </div>
                </div>
                {hasChildren && (
                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    <span>{children.length}</span>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Render children */}
        {hasChildren && (
          <div className="mt-2 space-y-2">
            {children.map((child) => renderCategory(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1
            className="text-4xl font-bold mb-2"
            style={{ color: secondaryColor }}
          >
            Categories
          </h1>
          <p className="text-gray-600">
            Browse products by category
          </p>
        </div>

        {/* Categories List */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-5 w-5 bg-gray-200 rounded animate-pulse" />
                    <div className="flex-1">
                      <div className="h-5 bg-gray-200 rounded animate-pulse w-48 mb-2" />
                      <div className="h-4 bg-gray-200 rounded animate-pulse w-96" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : rootCategories.length > 0 ? (
          <div className="space-y-4">
            {rootCategories.map((category) => renderCategory(category))}
          </div>
        ) : (
          <div className="text-center py-16">
            <FolderOpen className="h-20 w-20 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              No categories yet
            </h3>
            <p className="text-gray-500">
              Check back later for product categories
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
