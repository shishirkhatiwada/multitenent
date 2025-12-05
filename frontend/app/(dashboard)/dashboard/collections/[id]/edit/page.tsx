"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Plus, X, Search } from "lucide-react";
import { collectionsApi, productsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Link from "next/link";

interface Product {
  id: string;
  title: string;
  images: { url: string }[];
  variants: { price: string }[];
}

interface Collection {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  products?: {
    product: Product;
  }[];
}

export default function EditCollectionPage() {
  const router = useRouter();
  const params = useParams();
  const collectionId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<Product[]>([]);
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [productsLoading, setProductsLoading] = useState(false);

  useEffect(() => {
    fetchCollection();
  }, [collectionId]);

  useEffect(() => {
    if (showProductSearch) {
      fetchProducts();
    }
  }, [showProductSearch]);

  const fetchCollection = async () => {
    try {
      const response = await collectionsApi.getById(collectionId);
      if (response.data.success && response.data.data) {
        const collection = response.data.data as Collection;
        setName(collection.name);
        setDescription(collection.description || "");
        setSelectedProducts(collection.products?.map((p: any) => p.product) || []);
      }
    } catch (error) {
      console.error("Failed to fetch collection:", error);
      alert("Failed to load collection");
      router.push("/dashboard/collections");
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    setProductsLoading(true);
    try {
      const response = await productsApi.getAll({ limit: 100 });
      if (response.data.success && response.data.data) {
        const responseData = response.data.data as any;
        const productsList = responseData.products || responseData.data || [];
        setProducts(productsList);
      }
    } catch (error) {
      console.error("Failed to fetch products:", error);
    } finally {
      setProductsLoading(false);
    }
  };

  const handleAddProduct = (product: Product) => {
    if (!selectedProducts.find((p) => p.id === product.id)) {
      setSelectedProducts([...selectedProducts, product]);
    }
  };

  const handleRemoveProduct = (productId: string) => {
    setSelectedProducts(selectedProducts.filter((p) => p.id !== productId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name) {
      alert("Name is required");
      return;
    }

    setSaving(true);
    try {
      // Update collection basic info
      await collectionsApi.update(collectionId, {
        name,
        description: description || undefined,
      });

      // Get current products in collection
      const currentResponse = await collectionsApi.getById(collectionId);
      const currentProducts = currentResponse.data.data?.products?.map((p: any) => p.product.id) || [];
      
      // Remove products that are no longer selected
      for (const productId of currentProducts) {
        if (!selectedProducts.find((p) => p.id === productId)) {
          try {
            await collectionsApi.removeProduct(collectionId, productId);
          } catch (error) {
            console.error("Failed to remove product:", error);
          }
        }
      }
      
      // Add new products
      for (const product of selectedProducts) {
        if (!currentProducts.includes(product.id)) {
          try {
            await collectionsApi.addProduct(collectionId, product.id);
          } catch (error) {
            console.error("Failed to add product:", error);
          }
        }
      }

      router.push("/dashboard/collections");
    } catch (error: any) {
      console.error("Failed to update collection:", error);
      alert(error.response?.data?.error || "Failed to update collection");
    } finally {
      setSaving(false);
    }
  };

  const filteredProducts = products.filter(
    (product) =>
      product.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !selectedProducts.find((p) => p.id === product.id)
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <Button variant="ghost" className="mb-4" asChild>
          <Link href="/dashboard/collections">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Collections
          </Link>
        </Button>
        <h1 className="text-3xl font-bold text-gray-900">Edit Collection</h1>
        <p className="text-gray-600 mt-1">
          Update collection details and products
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold mb-4">Basic Information</h2>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Collection Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Summer Collection"
                required
              />
            </div>



            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe this collection..."
                rows={4}
              />
            </div>
          </div>
        </div>

        {/* Products */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Products ({selectedProducts.length})</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowProductSearch(!showProductSearch)}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Products
            </Button>
          </div>

          {/* Selected Products */}
          {selectedProducts.length > 0 && (
            <div className="space-y-2 mb-4">
              {selectedProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                >
                  {product.images[0] && (
                    <img
                      src={product.images[0].url}
                      alt={product.title}
                      className="w-12 h-12 object-cover rounded"
                    />
                  )}
                  <div className="flex-1">
                    <p className="font-medium text-sm">{product.title}</p>
                    <p className="text-sm text-gray-600">
                      ${Number(product.variants[0]?.price || 0).toFixed(2)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveProduct(product.id)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Product Search */}
          {showProductSearch && (
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {productsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg cursor-pointer"
                      onClick={() => handleAddProduct(product)}
                    >
                      {product.images[0] && (
                        <img
                          src={product.images[0].url}
                          alt={product.title}
                          className="w-10 h-10 object-cover rounded"
                        />
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-sm">{product.title}</p>
                        <p className="text-sm text-gray-600">
                          ${Number(product.variants[0]?.price || 0).toFixed(2)}
                        </p>
                      </div>
                      <Plus className="w-4 h-4 text-gray-400" />
                    </div>
                  ))}
                  {filteredProducts.length === 0 && (
                    <p className="text-center text-gray-500 py-4">
                      No products found
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {selectedProducts.length === 0 && !showProductSearch && (
            <p className="text-gray-500 text-sm">
              No products in this collection. Click "Add Products" to get started.
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" asChild>
            <Link href="/dashboard/collections">
              Cancel
            </Link>
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
