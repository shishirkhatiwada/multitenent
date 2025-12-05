"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  categoriesApi,
  collectionsApi,
  productsApi,
} from "@/lib/api";
import {
  Plus,
  Trash2,
  Upload,
  X,
  Loader2,
} from "lucide-react";
import type { Product, Category, Collection } from "@/types";

interface ProductFormProps {
  product?: Product;
  mode: "create" | "edit";
}

interface ProductVariantInput {
  id?: string;
  title: string;
  sku: string;
  price: string;
  compareAtPrice: string;
  inventory: string;
  options: Record<string, string>;
}

interface ProductImageInput {
  id?: string;
  url: string;
  altText: string;
  file?: File;
}

export function ProductForm({ product, mode }: ProductFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);

  // Form state
  const [title, setTitle] = useState(product?.title || "");
  const [description, setDescription] = useState(product?.description || "");
  const [status, setStatus] = useState<"DRAFT" | "ACTIVE" | "HIDDEN" | "ARCHIVED">(
    product?.status || "DRAFT"
  );
  const [categoryId, setCategoryId] = useState(product?.categoryId || "");
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);

  // Variants state
  const [variants, setVariants] = useState<ProductVariantInput[]>(
    product?.variants?.map((v) => ({
      id: v.id,
      title: v.title,
      sku: v.sku,
      price: v.price.toString(),
      compareAtPrice: v.compareAtPrice?.toString() || "",
      inventory: v.inventory.toString(),
      options: v.options,
    })) || [
      {
        title: "Default",
        sku: "",
        price: "",
        compareAtPrice: "",
        inventory: "0",
        options: {},
      },
    ]
  );

  // Images state
  const [images, setImages] = useState<ProductImageInput[]>(
    product?.images?.map((img) => ({
      id: img.id,
      url: img.url,
      altText: img.altText || "",
    })) || []
  );
  const [uploadingImages, setUploadingImages] = useState(false);

  // Validation errors
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Load categories and collections
  useEffect(() => {
    const loadData = async () => {
      try {
        const [categoriesRes, collectionsRes] = await Promise.all([
          categoriesApi.getAll().catch(() => ({ data: { data: [] } })),
          collectionsApi.getAll().catch(() => ({ data: { data: [] } })),
        ]);
        setCategories(categoriesRes.data.data || []);
        setCollections(collectionsRes.data.data || []);
      } catch (err) {
        console.error("Failed to load categories/collections:", err);
        // Set empty arrays if loading fails
        setCategories([]);
        setCollections([]);
      }
    };
    loadData();
  }, []);

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!title.trim()) {
      errors.title = "Title is required";
    }

    if (variants.length === 0) {
      errors.variants = "At least one variant is required";
    }

    variants.forEach((variant, index) => {
      if (!variant.sku.trim()) {
        errors[`variant_${index}_sku`] = "SKU is required";
      }
      if (!variant.price || parseFloat(variant.price) <= 0) {
        errors[`variant_${index}_price`] = "Valid price is required";
      }
      if (variant.inventory && parseInt(variant.inventory) < 0) {
        errors[`variant_${index}_inventory`] = "Inventory cannot be negative";
      }
    });

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle image upload
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingImages(true);
    const newImages: ProductImageInput[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      newImages.push({
        url: previewUrl,
        altText: "",
        file,
      });
    }

    setImages([...images, ...newImages]);
    setUploadingImages(false);
  };

  // Remove image
  const handleRemoveImage = (index: number) => {
    const newImages = [...images];
    // Revoke object URL if it's a preview
    if (newImages[index].file) {
      URL.revokeObjectURL(newImages[index].url);
    }
    newImages.splice(index, 1);
    setImages(newImages);
  };

  // Add variant
  const handleAddVariant = () => {
    setVariants([
      ...variants,
      {
        title: `Variant ${variants.length + 1}`,
        sku: "",
        price: "",
        compareAtPrice: "",
        inventory: "0",
        options: {},
      },
    ]);
  };

  // Remove variant
  const handleRemoveVariant = (index: number) => {
    if (variants.length === 1) {
      setError("At least one variant is required");
      return;
    }
    const newVariants = [...variants];
    newVariants.splice(index, 1);
    setVariants(newVariants);
  };

  // Update variant
  const handleUpdateVariant = (
    index: number,
    field: keyof ProductVariantInput,
    value: string
  ) => {
    const newVariants = [...variants];
    newVariants[index] = {
      ...newVariants[index],
      [field]: value,
    };
    setVariants(newVariants);
  };

  // Handle submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) {
      setError("Please fix the validation errors");
      return;
    }

    setLoading(true);

    try {
      // Prepare product data
      const productData = {
        title,
        description,
        status,
        categoryId: categoryId || undefined,
      };

      let productId: string;

      if (mode === "create") {
        // Create product
        const response = await productsApi.create(productData);
        productId = response.data.data.id;
      } else {
        // Update product
        await productsApi.update(product!.id, productData);
        productId = product!.id;
      }

      // Upload images
      for (const image of images) {
        if (image.file) {
          const formData = new FormData();
          formData.append("image", image.file);
          if (image.altText) {
            formData.append("altText", image.altText);
          }
          await productsApi.uploadImage(productId, formData);
        }
      }

      // Create/update variants
      for (const variant of variants) {
        // Skip if variant has no SKU or price (incomplete)
        if (!variant.sku || !variant.price) {
          continue;
        }

        const variantData = {
          title: variant.title,
          sku: variant.sku,
          price: parseFloat(variant.price),
          compareAtPrice: variant.compareAtPrice
            ? parseFloat(variant.compareAtPrice)
            : undefined,
          inventory: parseInt(variant.inventory) || 0,
          options: variant.options || {},
        };

        if (mode === "create" || !variant.id) {
          await productsApi.addVariant(productId, variantData);
        } else {
          await productsApi.updateVariant(productId, variant.id, variantData);
        }
      }

      // Add to collections
      for (const collectionId of selectedCollections) {
        await collectionsApi.addProduct(collectionId, productId);
      }

      // Redirect to products list
      router.push("/dashboard/products");
    } catch (err: any) {
      console.error("Product save error:", err);
      const errorMessage = err.details || err.message || "Failed to save product";
      setError(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Error Message */}
      {error && (
        <Card className="p-4 bg-red-50 border-red-200">
          <p className="text-red-800 text-sm">{error}</p>
        </Card>
      )}

      {/* Basic Information */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Basic Information
        </h2>
        <div className="space-y-4">
          {/* Title */}
          <div>
            <Label htmlFor="title">
              Title <span className="text-red-500">*</span>
            </Label>
            <Input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter product title"
              className={validationErrors.title ? "border-red-500" : ""}
            />
            {validationErrors.title && (
              <p className="text-red-500 text-sm mt-1">{validationErrors.title}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description">Description</Label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter product description"
              rows={4}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          {/* Status */}
          <div>
            <Label htmlFor="status">
              Status <span className="text-red-500">*</span>
            </Label>
            <select
              id="status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "DRAFT" | "ACTIVE" | "HIDDEN" | "ARCHIVED")
              }
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <option value="DRAFT">Draft</option>
              <option value="ACTIVE">Active</option>
              <option value="HIDDEN">Hidden</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>

          {/* Category */}
          <div>
            <Label htmlFor="category">Category</Label>
            <select
              id="category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          {/* Collections */}
          <div>
            <Label>Collections</Label>
            <div className="mt-2 space-y-2">
              {collections.map((collection) => (
                <label
                  key={collection.id}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedCollections.includes(collection.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedCollections([...selectedCollections, collection.id]);
                      } else {
                        setSelectedCollections(
                          selectedCollections.filter((id) => id !== collection.id)
                        );
                      }
                    }}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <span className="text-sm text-gray-700">{collection.name}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Product Images */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Product Images
        </h2>
        <div className="space-y-4">
          {/* Image Grid */}
          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {images.map((image, index) => (
                <div key={index} className="relative group">
                  <img
                    src={image.url}
                    alt={image.altText || `Product image ${index + 1}`}
                    className="w-full h-32 object-cover rounded-lg border"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(index)}
                    className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <Input
                    type="text"
                    value={image.altText}
                    onChange={(e) => {
                      const newImages = [...images];
                      newImages[index].altText = e.target.value;
                      setImages(newImages);
                    }}
                    placeholder="Alt text"
                    className="mt-2 text-xs"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Upload Button */}
          <div>
            <input
              type="file"
              id="image-upload"
              multiple
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <label htmlFor="image-upload">
              <Button
                type="button"
                variant="outline"
                disabled={uploadingImages}
                onClick={() => document.getElementById("image-upload")?.click()}
              >
                {uploadingImages ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Images
                  </>
                )}
              </Button>
            </label>
          </div>
        </div>
      </Card>

      {/* Variants */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Variants <span className="text-red-500">*</span>
          </h2>
          <Button type="button" variant="outline" size="sm" onClick={handleAddVariant}>
            <Plus className="h-4 w-4 mr-2" />
            Add Variant
          </Button>
        </div>

        {validationErrors.variants && (
          <p className="text-red-500 text-sm mb-4">{validationErrors.variants}</p>
        )}

        <div className="space-y-4">
          {variants.map((variant, index) => (
            <Card key={index} className="p-4 bg-gray-50">
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-900">
                  Variant {index + 1}
                </h3>
                {variants.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveVariant(index)}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Variant Title */}
                <div>
                  <Label htmlFor={`variant-${index}-title`}>Title</Label>
                  <Input
                    id={`variant-${index}-title`}
                    type="text"
                    value={variant.title}
                    onChange={(e) =>
                      handleUpdateVariant(index, "title", e.target.value)
                    }
                    placeholder="e.g., Small / Red"
                  />
                </div>

                {/* SKU */}
                <div>
                  <Label htmlFor={`variant-${index}-sku`}>
                    SKU <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id={`variant-${index}-sku`}
                    type="text"
                    value={variant.sku}
                    onChange={(e) =>
                      handleUpdateVariant(index, "sku", e.target.value)
                    }
                    placeholder="e.g., PROD-001-SM-RED"
                    className={
                      validationErrors[`variant_${index}_sku`]
                        ? "border-red-500"
                        : ""
                    }
                  />
                  {validationErrors[`variant_${index}_sku`] && (
                    <p className="text-red-500 text-sm mt-1">
                      {validationErrors[`variant_${index}_sku`]}
                    </p>
                  )}
                </div>

                {/* Price */}
                <div>
                  <Label htmlFor={`variant-${index}-price`}>
                    Price <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id={`variant-${index}-price`}
                    type="number"
                    step="0.01"
                    min="0"
                    value={variant.price}
                    onChange={(e) =>
                      handleUpdateVariant(index, "price", e.target.value)
                    }
                    placeholder="0.00"
                    className={
                      validationErrors[`variant_${index}_price`]
                        ? "border-red-500"
                        : ""
                    }
                  />
                  {validationErrors[`variant_${index}_price`] && (
                    <p className="text-red-500 text-sm mt-1">
                      {validationErrors[`variant_${index}_price`]}
                    </p>
                  )}
                </div>

                {/* Compare At Price */}
                <div>
                  <Label htmlFor={`variant-${index}-compareAtPrice`}>
                    Compare at Price
                  </Label>
                  <Input
                    id={`variant-${index}-compareAtPrice`}
                    type="number"
                    step="0.01"
                    min="0"
                    value={variant.compareAtPrice}
                    onChange={(e) =>
                      handleUpdateVariant(index, "compareAtPrice", e.target.value)
                    }
                    placeholder="0.00"
                  />
                </div>

                {/* Inventory */}
                <div>
                  <Label htmlFor={`variant-${index}-inventory`}>Inventory</Label>
                  <Input
                    id={`variant-${index}-inventory`}
                    type="number"
                    min="0"
                    value={variant.inventory}
                    onChange={(e) =>
                      handleUpdateVariant(index, "inventory", e.target.value)
                    }
                    placeholder="0"
                    className={
                      validationErrors[`variant_${index}_inventory`]
                        ? "border-red-500"
                        : ""
                    }
                  />
                  {validationErrors[`variant_${index}_inventory`] && (
                    <p className="text-red-500 text-sm mt-1">
                      {validationErrors[`variant_${index}_inventory`]}
                    </p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </Card>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : mode === "create" ? (
            "Create Product"
          ) : (
            "Update Product"
          )}
        </Button>
      </div>
    </form>
  );
}
