"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { 
  ShoppingCart, 
  Heart, 
  ChevronLeft, 
  ChevronRight,
  Check,
  X,
  Minus,
  Plus
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { storefrontApi, wishlistApi, productsApi } from "@/lib/api";
import { useCart } from "@/hooks/useCart";
import { useThemeStore } from "@/stores/themeStore";
import { useAuthStore } from "@/stores/authStore";
import type { Product, ProductVariant } from "@/types";

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  
  const { themeSettings } = useThemeStore();
  const { isAuthenticated } = useAuthStore();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [addingToWishlist, setAddingToWishlist] = useState(false);
  const [isInWishlist, setIsInWishlist] = useState(false);

  const primaryColor = themeSettings?.colors?.primary || "#FF5872";
  const secondaryColor = themeSettings?.colors?.secondary || "#111111";

  // Fetch product
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        
        // Check if user is authenticated (for localhost development)
        const isAuth = typeof window !== "undefined" && localStorage.getItem("auth-storage");
        
        let response;
        if (isAuth) {
          // For development: fetch all products and find by slug
          const allProductsResponse = await productsApi.getAll({ page: 1, limit: 100 });
          if (allProductsResponse.data.success && allProductsResponse.data.data) {
            const responseData = allProductsResponse.data.data;
            const productsList = responseData.products || responseData.data || [];
            const foundProduct = productsList.find((p: Product) => p.slug === slug);
            
            if (foundProduct) {
              setProduct(foundProduct);
              if (foundProduct.variants && foundProduct.variants.length > 0) {
                setSelectedVariant(foundProduct.variants[0]);
              }
            }
          }
        } else {
          // For production: use storefront API
          response = await storefrontApi.getProductBySlug(slug);
          
          if (response.data.success && response.data.data) {
            const productData = response.data.data;
            setProduct(productData);
            
            if (productData.variants && productData.variants.length > 0) {
              setSelectedVariant(productData.variants[0]);
            }
          }
        }
      } catch (error) {
        console.error("Failed to fetch product:", error);
      } finally {
        setLoading(false);
      }
    };

    if (slug) {
      fetchProduct();
    }
  }, [slug]);

  const handleAddToCart = async () => {
    if (!product || !selectedVariant) return;

    try {
      setAddingToCart(true);
      const result = await addItem(product, selectedVariant, quantity);
      
      if (result.success) {
        // Show success message (you could use a toast notification here)
        alert("Added to cart!");
      } else {
        alert(result.error || "Failed to add to cart");
      }
    } catch (error) {
      console.error("Failed to add to cart:", error);
      alert("Failed to add to cart");
    } finally {
      setAddingToCart(false);
    }
  };

  const handleAddToWishlist = async () => {
    if (!product) return;
    
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    try {
      setAddingToWishlist(true);
      
      if (isInWishlist) {
        await wishlistApi.remove(product.id);
        setIsInWishlist(false);
      } else {
        await wishlistApi.add(product.id);
        setIsInWishlist(true);
      }
    } catch (error) {
      console.error("Failed to update wishlist:", error);
      alert("Failed to update wishlist");
    } finally {
      setAddingToWishlist(false);
    }
  };

  const handleQuantityChange = (delta: number) => {
    const newQuantity = quantity + delta;
    if (newQuantity >= 1 && selectedVariant && newQuantity <= selectedVariant.inventory) {
      setQuantity(newQuantity);
    }
  };

  const handleVariantSelect = (variant: ProductVariant) => {
    setSelectedVariant(variant);
    setQuantity(1); // Reset quantity when variant changes
  };

  const nextImage = () => {
    if (product?.images) {
      setSelectedImage((prev) => (prev + 1) % product.images.length);
    }
  };

  const prevImage = () => {
    if (product?.images) {
      setSelectedImage((prev) => (prev - 1 + product.images.length) % product.images.length);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Image skeleton */}
            <div className="aspect-square bg-gray-200 animate-pulse rounded-lg" />
            
            {/* Content skeleton */}
            <div className="space-y-4">
              <div className="h-8 bg-gray-200 animate-pulse rounded w-3/4" />
              <div className="h-6 bg-gray-200 animate-pulse rounded w-1/4" />
              <div className="h-20 bg-gray-200 animate-pulse rounded" />
              <div className="h-12 bg-gray-200 animate-pulse rounded w-1/2" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-700 mb-2">Product not found</h2>
          <p className="text-gray-500 mb-4">The product you're looking for doesn't exist</p>
          <Button asChild>
            <Link href="/products">Back to Products</Link>
          </Button>
        </div>
      </div>
    );
  }

  const isOutOfStock = !selectedVariant || selectedVariant.inventory === 0;
  const hasDiscount = selectedVariant?.compareAtPrice && selectedVariant.compareAtPrice > selectedVariant.price;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="mb-6 text-sm">
          <ol className="flex items-center space-x-2 text-gray-500">
            <li>
              <Link href="/" className="hover:text-gray-700">Home</Link>
            </li>
            <li>/</li>
            <li>
              <Link href="/products" className="hover:text-gray-700">Products</Link>
            </li>
            <li>/</li>
            <li className="text-gray-700 font-medium">{product.title}</li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Image Gallery */}
          <div className="space-y-4">
            {/* Main Image */}
            <Card className="overflow-hidden">
              <div className="relative aspect-square bg-gray-100">
                {product.images && product.images.length > 0 ? (
                  <>
                    <Image
                      src={product.images[selectedImage].url}
                      alt={product.images[selectedImage].altText || product.title}
                      fill
                      className="object-cover"
                      priority
                    />
                    
                    {/* Navigation Arrows */}
                    {product.images.length > 1 && (
                      <>
                        <button
                          onClick={prevImage}
                          className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-full shadow-lg transition-colors"
                          aria-label="Previous image"
                        >
                          <ChevronLeft className="h-6 w-6" />
                        </button>
                        <button
                          onClick={nextImage}
                          className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-full shadow-lg transition-colors"
                          aria-label="Next image"
                        >
                          <ChevronRight className="h-6 w-6" />
                        </button>
                      </>
                    )}

                    {/* Sale Badge */}
                    {hasDiscount && (
                      <div 
                        className="absolute top-4 left-4 text-white text-sm font-semibold px-3 py-1 rounded"
                        style={{ backgroundColor: primaryColor }}
                      >
                        Sale
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <ShoppingCart className="h-24 w-24 text-gray-300" />
                  </div>
                )}
              </div>
            </Card>

            {/* Thumbnail Images */}
            {product.images && product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {product.images.map((image, index) => (
                  <button
                    key={image.id}
                    onClick={() => setSelectedImage(index)}
                    className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                      selectedImage === index
                        ? "border-primary"
                        : "border-transparent hover:border-gray-300"
                    }`}
                    style={selectedImage === index ? { borderColor: primaryColor } : {}}
                  >
                    <Image
                      src={image.url}
                      alt={image.altText || `${product.title} ${index + 1}`}
                      fill
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {/* Title and Category */}
            <div>
              {product.category && (
                <p className="text-sm text-gray-500 mb-2">
                  {product.category.name}
                </p>
              )}
              <h1 
                className="text-3xl lg:text-4xl font-bold mb-2"
                style={{ color: secondaryColor }}
              >
                {product.title}
              </h1>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <p 
                className="text-3xl font-bold"
                style={{ color: primaryColor }}
              >
                ${Number(selectedVariant?.price || 0).toFixed(2)}
              </p>
              {hasDiscount && (
                <>
                  <p className="text-xl text-gray-400 line-through">
                    ${Number(selectedVariant?.compareAtPrice || 0).toFixed(2)}
                  </p>
                  <span className="text-sm font-semibold text-green-600">
                    Save ${(Number(selectedVariant?.compareAtPrice || 0) - Number(selectedVariant?.price || 0)).toFixed(2)}
                  </span>
                </>
              )}
            </div>

            {/* Availability Status */}
            <div className="flex items-center gap-2">
              {isOutOfStock ? (
                <>
                  <X className="h-5 w-5 text-red-500" />
                  <span className="text-red-600 font-medium">Out of Stock</span>
                </>
              ) : (
                <>
                  <Check className="h-5 w-5 text-green-500" />
                  <span className="text-green-600 font-medium">
                    In Stock ({selectedVariant?.inventory} available)
                  </span>
                </>
              )}
            </div>

            {/* Description */}
            {product.description && (
              <div>
                <h3 className="font-semibold text-lg mb-2">Description</h3>
                <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              </div>
            )}

            {/* Variant Selector */}
            {product.variants && product.variants.length > 1 && (
              <div>
                <Label className="mb-3 block font-semibold">
                  Select Variant
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  {product.variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    const isAvailable = variant.inventory > 0;
                    
                    return (
                      <button
                        key={variant.id}
                        onClick={() => handleVariantSelect(variant)}
                        disabled={!isAvailable}
                        className={`p-3 rounded-lg border-2 transition-all text-left ${
                          isSelected
                            ? "border-primary bg-primary/5"
                            : isAvailable
                            ? "border-gray-200 hover:border-gray-300"
                            : "border-gray-200 opacity-50 cursor-not-allowed"
                        }`}
                        style={isSelected ? { borderColor: primaryColor, backgroundColor: `${primaryColor}10` } : {}}
                      >
                        <div className="font-medium">{variant.title}</div>
                        <div className="text-sm text-gray-600">
                          ${Number(variant.price).toFixed(2)}
                        </div>
                        {!isAvailable && (
                          <div className="text-xs text-red-500 mt-1">Out of stock</div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Selector */}
            {!isOutOfStock && (
              <div>
                <Label className="mb-3 block font-semibold">Quantity</Label>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="text-lg font-medium w-12 text-center">
                    {quantity}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleQuantityChange(1)}
                    disabled={!selectedVariant || quantity >= selectedVariant.inventory}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                onClick={handleAddToCart}
                disabled={isOutOfStock || addingToCart}
                className="flex-1 text-white"
                style={{ backgroundColor: primaryColor }}
                size="lg"
              >
                <ShoppingCart className="h-5 w-5 mr-2" />
                {addingToCart ? "Adding..." : isOutOfStock ? "Out of Stock" : "Add to Cart"}
              </Button>
              
              <Button
                variant="outline"
                size="lg"
                onClick={handleAddToWishlist}
                disabled={addingToWishlist}
                className="px-4"
              >
                <Heart 
                  className={`h-5 w-5 ${isInWishlist ? "fill-current" : ""}`}
                  style={isInWishlist ? { color: primaryColor } : {}}
                />
              </Button>
            </div>

            {/* Product Details */}
            {selectedVariant && (
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3">Product Details</h3>
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-gray-600">SKU:</dt>
                      <dd className="font-medium">{selectedVariant.sku}</dd>
                    </div>
                    {Object.entries(selectedVariant.options).map(([key, value]) => (
                      <div key={key} className="flex justify-between">
                        <dt className="text-gray-600 capitalize">{key}:</dt>
                        <dd className="font-medium">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
