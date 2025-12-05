"use client";

import { ProductForm } from "@/components/dashboard";

export default function NewProductPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Create Product</h1>
        <p className="text-gray-600 mt-2">
          Add a new product to your store
        </p>
      </div>

      {/* Product Form */}
      <ProductForm mode="create" />
    </div>
  );
}
