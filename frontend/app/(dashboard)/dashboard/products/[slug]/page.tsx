"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { productsApi } from "@/lib/api";
import {
  Loader2,
  Edit,
  Trash2,
  ArrowLeft,
} from "lucide-react";
import type { Product } from "@/types";

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.slug as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const loadProduct = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await productsApi.getById(productId);
        setProduct(response.data.data);
      } catch (err: any) {
        setError(err.message || "Failed to load product");
      } finally {
        setLoading(false);
      }
    };

    if (productId) {
      loadProduct();
    }
  }, [productId]);

  const handleDelete = async () => {
    if (!product) return;

    if (
      window.confirm(
        `Are you sure you want to delete "${product.title}"? This action cannot be undone.`
      )
    ) {
      try {
        setDeleting(true);
        await productsApi.delete(productId);
        router.push("/dashboard/products");
      } catch (err: any) {
        setError(err.message || "Failed to delete product");
        setDeleting(false);
      }
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      DRAFT: "bg-gray-100 text-gray-800",
      ACTIVE: "bg-green-100 text-green-800",
      HIDDEN: "bg-yellow-100 text-yellow-800",
      ARCHIVED: "bg-red-100 text-red-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  const getTotalInventory = () => {
    if (!product?.variants || product.variants.length === 0) return 0;
    return product.variants.reduce((sum, variant) => sum + (variant.inventory || 0), 0);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Loading product...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/products">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Product Details</h1>
        </div>
        <Card className="p-6 bg-red-50 border-red-200">
          <p className="text-red-800">{error || "Product not found"}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/products">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{product.title}</h1>
            <p className="text-gray-600 mt-1">Product Details</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/dashboard/products/${productId}/edit`}>
            <Button variant="outline">
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          </Link>
          <Button
            variant="outline"
            onClick={handleDelete}
            disabled={deleting}
            className="text-red-600 hover:text-red-700"
          >
            {deleting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Product Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Images */}
          {product.images && product.images.length > 0 && (
            <Card className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Images</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {product.images.map((image) => (
                  <img
                    key={image.id}
                    src={image.url}
                    alt={image.altText || product.title}
                    className="w-full h-48 object-cover rounded-lg border"
                  />
                ))}
              </div>
            </Card>
          )}

          {/* Description */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Description</h2>
            <p className="text-gray-700 whitespace-pre-wrap">
              {product.description || "No description provided"}
            </p>
          </Card>

          {/* Variants */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Variants ({product.variants?.length || 0})
            </h2>
            <div className="space-y-4">
              {product.variants && product.variants.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-2 px-3 text-sm font-medium text-gray-600">
                          Title
                        </th>
                        <th className="text-left py-2 px-3 text-sm font-medium text-gray-600">
                          SKU
                        </th>
                        <th className="text-right py-2 px-3 text-sm font-medium text-gray-600">
                          Price
                        </th>
                        <th className="text-right py-2 px-3 text-sm font-medium text-gray-600">
                          Inventory
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {product.variants.map((variant) => (
                        <tr key={variant.id} className="border-b border-gray-100">
                          <td className="py-3 px-3 text-sm text-gray-900">
                            {variant.title}
                          </td>
                          <td className="py-3 px-3 text-sm text-gray-600">
                            {variant.sku}
                          </td>
                          <td className="py-3 px-3 text-sm text-gray-900 text-right">
                            <div>
                              <span className="font-medium">
                                {formatCurrency(variant.price)}
                              </span>
                              {variant.compareAtPrice && (
                                <span className="ml-2 text-gray-500 line-through text-xs">
                                  {formatCurrency(variant.compareAtPrice)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-sm text-gray-900 text-right">
                            {variant.inventory}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No variants available</p>
              )}
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status */}
          <Card className="p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Status</h3>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                product.status
              )}`}
            >
              {product.status}
            </span>
          </Card>

          {/* Inventory Summary */}
          <Card className="p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">
              Total Inventory
            </h3>
            <p className="text-2xl font-bold text-gray-900">
              {getTotalInventory()}
            </p>
            <p className="text-sm text-gray-500 mt-1">units in stock</p>
          </Card>

          {/* Category */}
          <Card className="p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-2">Category</h3>
            <p className="text-gray-900">
              {product.category?.name || "No category"}
            </p>
          </Card>

          {/* Metadata */}
          <Card className="p-6">
            <h3 className="text-sm font-medium text-gray-600 mb-3">Metadata</h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-600">Product ID:</span>
                <p className="text-gray-900 font-mono text-xs mt-1 break-all">
                  {product.id}
                </p>
              </div>
              <div>
                <span className="text-gray-600">Slug:</span>
                <p className="text-gray-900 mt-1">{product.slug}</p>
              </div>
              <div>
                <span className="text-gray-600">Created:</span>
                <p className="text-gray-900 mt-1">
                  {new Date(product.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div>
                <span className="text-gray-600">Updated:</span>
                <p className="text-gray-900 mt-1">
                  {new Date(product.updatedAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
