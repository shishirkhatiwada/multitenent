"use client";

import { useEffect, useState } from "react";
import { useAuth, useWishlist } from "@/hooks";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Heart, ShoppingCart, X } from "lucide-react";

export default function WishlistPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const { items, loading, error, removeFromWishlist, moveToCart } = useWishlist({ autoFetch: false });
  const [isInitializing, setIsInitializing] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
    } else {
      setIsInitializing(false);
    }
  }, [isAuthenticated, router]);

  const handleRemove = async (productId: string) => {
    setRemovingId(productId);
    await removeFromWishlist(productId);
    setRemovingId(null);
  };

  const handleMoveToCart = async (productId: string) => {
    setMovingId(productId);
    const result = await moveToCart(productId);
    setMovingId(null);
    
    if (result.success) {
      // Show success message or toast
      alert("Item moved to cart!");
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  if (isInitializing) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link href="/account">
            <Button variant="ghost" className="mb-4 flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Account
            </Button>
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
                <Heart className="h-8 w-8 text-pink-600" />
                My Wishlist
              </h1>
              <p className="text-gray-600">
                {items.length} {items.length === 1 ? "item" : "items"} saved
              </p>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading wishlist...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-600">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {!loading && !error && items.length === 0 && (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-12">
                <Heart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Your wishlist is empty</h3>
                <p className="text-gray-600 mb-6">
                  Save items you love to your wishlist and come back to them later.
                </p>
                <Link href="/products">
                  <Button>Start Shopping</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Wishlist Items */}
        {!loading && !error && items.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => {
              const product = item.product;
              const mainImage = product.images?.[0];
              const mainVariant = product.variants?.[0];
              const isInStock = mainVariant && mainVariant.inventory > 0;

              return (
                <Card key={item.id} className="group relative overflow-hidden hover:shadow-lg transition-shadow">
                  {/* Remove Button */}
                  <button
                    onClick={() => handleRemove(item.productId)}
                    disabled={removingId === item.productId}
                    className="absolute top-2 right-2 z-10 p-2 bg-white rounded-full shadow-md hover:bg-red-50 transition-colors"
                    aria-label="Remove from wishlist"
                  >
                    {removingId === item.productId ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                    ) : (
                      <X className="h-4 w-4 text-red-600" />
                    )}
                  </button>

                  {/* Product Image */}
                  <Link href={`/products/${product.slug}`}>
                    <div className="relative aspect-square bg-gray-100">
                      {mainImage ? (
                        <Image
                          src={mainImage.url}
                          alt={mainImage.altText || product.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <span className="text-gray-400">No image</span>
                        </div>
                      )}
                      {!isInStock && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                          <span className="bg-white px-2.5 py-0.5 rounded-full text-xs font-semibold">
                            Out of Stock
                          </span>
                        </div>
                      )}
                    </div>
                  </Link>

                  <CardContent className="p-4">
                    {/* Product Info */}
                    <Link href={`/products/${product.slug}`}>
                      <h3 className="font-semibold mb-1 hover:text-blue-600 transition-colors line-clamp-2">
                        {product.title}
                      </h3>
                    </Link>
                    
                    {product.description && (
                      <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                        {product.description}
                      </p>
                    )}

                    {/* Price */}
                    {mainVariant && (
                      <div className="mb-4">
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-bold">
                            {formatCurrency(mainVariant.price)}
                          </span>
                          {mainVariant.compareAtPrice && mainVariant.compareAtPrice > mainVariant.price && (
                            <span className="text-sm text-gray-500 line-through">
                              {formatCurrency(mainVariant.compareAtPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="space-y-2">
                      <Button
                        onClick={() => handleMoveToCart(item.productId)}
                        disabled={!isInStock || movingId === item.productId}
                        className="w-full flex items-center justify-center gap-2"
                      >
                        {movingId === item.productId ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Moving...
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="h-4 w-4" />
                            Add to Cart
                          </>
                        )}
                      </Button>
                      
                      <Link href={`/products/${product.slug}`}>
                        <Button variant="outline" className="w-full">
                          View Details
                        </Button>
                      </Link>
                    </div>

                    {/* Added Date */}
                    <p className="text-xs text-gray-500 mt-3">
                      Added {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
