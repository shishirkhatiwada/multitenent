"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Edit, Trash2, Package } from "lucide-react";
import { collectionsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";

interface Collection {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  _count?: {
    products: number;
  };
  products?: any[];
  createdAt: string;
}

export default function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchCollections();
  }, []);

  const fetchCollections = async () => {
    try {
      const response = await collectionsApi.getAll();
      if (response.data.success && response.data.data) {
        setCollections(response.data.data);
      }
    } catch (error) {
      console.error("Failed to fetch collections:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this collection?")) return;

    setDeleteLoading(id);
    try {
      await collectionsApi.delete(id);
      setCollections(collections.filter((c) => c.id !== id));
    } catch (error) {
      console.error("Failed to delete collection:", error);
      alert("Failed to delete collection");
    } finally {
      setDeleteLoading(null);
    }
  };

  const filteredCollections = collections.filter((collection) =>
    collection.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Collections</h1>
          <p className="text-gray-600 mt-1">
            Organize your products into collections
          </p>
        </div>
        <Button className="flex items-center gap-2" asChild>
          <Link href="/dashboard/collections/new">
            <Plus className="w-4 h-4" />
            Create Collection
          </Link>
        </Button>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            type="text"
            placeholder="Search collections..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Collections Grid */}
      {filteredCollections.length === 0 ? (
        <div className="text-center py-12">
          <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {searchQuery ? "No collections found" : "No collections yet"}
          </h3>
          <p className="text-gray-600 mb-4">
            {searchQuery
              ? "Try adjusting your search"
              : "Create your first collection to organize products"}
          </p>
          {!searchQuery && (
            <Button asChild>
              <Link href="/dashboard/collections/new">Create Collection</Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCollections.map((collection) => {
            // Get first product image as collection thumbnail
            const thumbnailImage = collection.products?.[0]?.product?.images?.[0]?.url;
            const productCount = collection._count?.products || collection.products?.length || 0;
            
            return (
              <div
                key={collection.id}
                className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-xl transition-all duration-300"
              >
                {/* Collection Image */}
                <div className="relative h-48 bg-gradient-to-br from-purple-50 to-blue-50 overflow-hidden">
                  {thumbnailImage ? (
                    <img
                      src={thumbnailImage}
                      alt={collection.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="w-16 h-16 text-gray-300" />
                    </div>
                  )}
                  <div className="absolute top-3 right-3 flex gap-2">
                    <Button 
                      variant="secondary" 
                      size="sm" 
                      className="h-8 w-8 p-0 bg-white/90 hover:bg-white"
                      asChild
                    >
                      <Link href={`/dashboard/collections/${collection.id}/edit`}>
                        <Edit className="w-4 h-4" />
                      </Link>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-8 w-8 p-0 bg-white/90 hover:bg-white hover:text-red-600"
                      onClick={() => handleDelete(collection.id)}
                      disabled={deleteLoading === collection.id}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  {productCount > 0 && (
                    <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full">
                      <span className="text-sm font-medium text-gray-900">
                        {productCount} {productCount === 1 ? 'product' : 'products'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Collection Info */}
                <div className="p-5">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1 group-hover:text-purple-600 transition-colors">
                    {collection.name}
                  </h3>
                  <p className="text-sm text-gray-500 mb-3">/{collection.slug}</p>
                  
                  {collection.description && (
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                      {collection.description}
                    </p>
                  )}

                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full group-hover:bg-purple-50 group-hover:border-purple-200 group-hover:text-purple-700 transition-colors"
                    asChild
                  >
                    <Link href={`/dashboard/collections/${collection.id}/edit`}>
                      Manage Collection
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
