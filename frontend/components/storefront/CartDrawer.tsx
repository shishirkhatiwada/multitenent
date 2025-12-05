"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { X, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/useCart";
import { useRouter } from "next/navigation";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const router = useRouter();
  const { items, subtotal, itemCount, updateQuantity, removeItem } = useCart();
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());

  const handleUpdateQuantity = async (itemId: string, newQuantity: number) => {
    setUpdatingItems((prev) => new Set(prev).add(itemId));
    await updateQuantity(itemId, newQuantity);
    setUpdatingItems((prev) => {
      const next = new Set(prev);
      next.delete(itemId);
      return next;
    });
  };

  const handleRemoveItem = async (itemId: string) => {
    setUpdatingItems((prev) => new Set(prev).add(itemId));
    await removeItem(itemId);
    setUpdatingItems((prev) => {
      const next = new Set(prev);
      next.delete(itemId);
      return next;
    });
  };

  const handleCheckout = () => {
    onClose();
    router.push("/cart");
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Shopping Cart</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-5 w-5" />
            <span className="sr-only">Close</span>
          </Button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <ShoppingBag className="h-16 w-16 text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Your cart is empty
              </h3>
              <p className="text-sm text-gray-500 mb-6">
                Add some products to get started
              </p>
              <Button onClick={onClose}>Continue Shopping</Button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const isUpdating = updatingItems.has(item.id);
                const imageUrl = item.product.images?.[0]?.url || "/placeholder-product.png";

                return (
                  <div
                    key={item.id}
                    className={`flex gap-4 border-b pb-4 ${
                      isUpdating ? "opacity-50 pointer-events-none" : ""
                    }`}
                  >
                    {/* Product Image */}
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-md border"
                      onClick={onClose}
                    >
                      <Image
                        src={imageUrl}
                        alt={item.product.title}
                        fill
                        className="object-cover"
                      />
                    </Link>

                    {/* Product Details */}
                    <div className="flex flex-1 flex-col">
                      <div className="flex justify-between">
                        <div className="flex-1">
                          <Link
                            href={`/products/${item.product.slug}`}
                            className="text-sm font-medium text-gray-900 hover:text-gray-700"
                            onClick={onClose}
                          >
                            {item.product.title}
                          </Link>
                          <p className="mt-1 text-sm text-gray-500">
                            {item.variant.title}
                          </p>
                          {Object.keys(item.variant.options).length > 0 && (
                            <p className="mt-1 text-xs text-gray-400">
                              {Object.entries(item.variant.options)
                                .map(([key, value]) => `${key}: ${value}`)
                                .join(", ")}
                            </p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 -mt-1"
                          onClick={() => handleRemoveItem(item.id)}
                          disabled={isUpdating}
                        >
                          <Trash2 className="h-4 w-4 text-gray-400 hover:text-red-500" />
                          <span className="sr-only">Remove</span>
                        </Button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        {/* Quantity Controls */}
                        <div className="flex items-center border rounded-md">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-none"
                            onClick={() =>
                              handleUpdateQuantity(item.id, item.quantity - 1)
                            }
                            disabled={isUpdating || item.quantity <= 1}
                          >
                            <Minus className="h-3 w-3" />
                            <span className="sr-only">Decrease quantity</span>
                          </Button>
                          <span className="w-12 text-center text-sm font-medium">
                            {item.quantity}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-none"
                            onClick={() =>
                              handleUpdateQuantity(item.id, item.quantity + 1)
                            }
                            disabled={
                              isUpdating || item.quantity >= item.variant.inventory
                            }
                          >
                            <Plus className="h-3 w-3" />
                            <span className="sr-only">Increase quantity</span>
                          </Button>
                        </div>

                        {/* Price */}
                        <p className="text-sm font-semibold text-gray-900">
                          ${(item.variant.price * item.quantity).toFixed(2)}
                        </p>
                      </div>

                      {/* Stock Warning */}
                      {item.quantity >= item.variant.inventory && (
                        <p className="mt-1 text-xs text-amber-600">
                          Max quantity reached
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t px-6 py-4 space-y-4">
            {/* Subtotal */}
            <div className="flex items-center justify-between text-base font-medium">
              <p className="text-gray-900">Subtotal</p>
              <p className="text-gray-900">${subtotal.toFixed(2)}</p>
            </div>

            {/* Note */}
            <p className="text-xs text-gray-500">
              Shipping and taxes calculated at checkout
            </p>

            {/* Checkout Button */}
            <Button
              className="w-full"
              size="lg"
              onClick={handleCheckout}
            >
              Checkout ({itemCount} {itemCount === 1 ? "item" : "items"})
            </Button>

            {/* Continue Shopping */}
            <Button
              variant="outline"
              className="w-full"
              onClick={onClose}
            >
              Continue Shopping
            </Button>
          </div>
        )}
      </div>
    </>
  );
}
