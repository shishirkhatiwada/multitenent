"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCart } from "@/hooks/useCart";
import { discountsApi } from "@/lib/api";

export default function CartPage() {
  const router = useRouter();
  const { items, subtotal, total, itemCount, updateQuantity, removeItem } = useCart();
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());
  const [discountCode, setDiscountCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    type: string;
    value: number;
    discountAmount: number;
  } | null>(null);
  const [discountError, setDiscountError] = useState("");
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false);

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

  const handleApplyDiscount = async () => {
    if (!discountCode.trim()) {
      setDiscountError("Please enter a discount code");
      return;
    }

    setIsApplyingDiscount(true);
    setDiscountError("");

    try {
      const response = await discountsApi.validate(discountCode, subtotal);
      const discount = response.data.data;

      // Calculate discount amount
      let discountAmount = 0;
      if (discount.type === "PERCENTAGE") {
        discountAmount = (subtotal * discount.value) / 100;
      } else if (discount.type === "FIXED") {
        discountAmount = discount.value;
      }

      setAppliedDiscount({
        code: discount.code,
        type: discount.type,
        value: discount.value,
        discountAmount,
      });
      setDiscountError("");
    } catch (error: any) {
      setDiscountError(error.message || "Invalid discount code");
      setAppliedDiscount(null);
    } finally {
      setIsApplyingDiscount(false);
    }
  };

  const handleRemoveDiscount = () => {
    setAppliedDiscount(null);
    setDiscountCode("");
    setDiscountError("");
  };

  const finalTotal = appliedDiscount
    ? Math.max(0, total - appliedDiscount.discountAmount)
    : total;

  const handleCheckout = () => {
    // Navigate to checkout with discount code if applied
    const params = new URLSearchParams();
    if (appliedDiscount) {
      params.set("discount", appliedDiscount.code);
    }
    router.push(`/checkout${params.toString() ? `?${params.toString()}` : ""}`);
  };

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="flex flex-col items-center justify-center text-center max-w-md mx-auto">
          <ShoppingBag className="h-24 w-24 text-gray-300 mb-6" />
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Your cart is empty
          </h1>
          <p className="text-gray-600 mb-8">
            Looks like you haven't added anything to your cart yet. Start shopping to fill it up!
          </p>
          <Button size="lg" onClick={() => router.push("/products")}>
            Start Shopping
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => {
            const isUpdating = updatingItems.has(item.id);
            const imageUrl = item.product.images?.[0]?.url || "/placeholder-product.png";

            return (
              <Card
                key={item.id}
                className={isUpdating ? "opacity-50 pointer-events-none" : ""}
              >
                <CardContent className="p-6">
                  <div className="flex gap-6">
                    {/* Product Image */}
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="relative h-32 w-32 flex-shrink-0 overflow-hidden rounded-lg border"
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
                            className="text-lg font-semibold text-gray-900 hover:text-gray-700"
                          >
                            {item.product.title}
                          </Link>
                          <p className="mt-1 text-sm text-gray-600">
                            {item.variant.title}
                          </p>
                          {Object.keys(item.variant.options).length > 0 && (
                            <p className="mt-1 text-sm text-gray-500">
                              {Object.entries(item.variant.options)
                                .map(([key, value]) => `${key}: ${value}`)
                                .join(" • ")}
                            </p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveItem(item.id)}
                          disabled={isUpdating}
                        >
                          <Trash2 className="h-5 w-5 text-gray-400 hover:text-red-500" />
                          <span className="sr-only">Remove</span>
                        </Button>
                      </div>

                      <div className="mt-4 flex items-center justify-between">
                        {/* Quantity Controls */}
                        <div className="flex items-center gap-4">
                          <span className="text-sm text-gray-600">Quantity:</span>
                          <div className="flex items-center border rounded-lg">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-10 w-10 rounded-none"
                              onClick={() =>
                                handleUpdateQuantity(item.id, item.quantity - 1)
                              }
                              disabled={isUpdating || item.quantity <= 1}
                            >
                              <Minus className="h-4 w-4" />
                              <span className="sr-only">Decrease quantity</span>
                            </Button>
                            <span className="w-16 text-center text-sm font-medium">
                              {item.quantity}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-10 w-10 rounded-none"
                              onClick={() =>
                                handleUpdateQuantity(item.id, item.quantity + 1)
                              }
                              disabled={
                                isUpdating || item.quantity >= item.variant.inventory
                              }
                            >
                              <Plus className="h-4 w-4" />
                              <span className="sr-only">Increase quantity</span>
                            </Button>
                          </div>
                        </div>

                        {/* Price */}
                        <div className="text-right">
                          <p className="text-lg font-bold text-gray-900">
                            ${(item.variant.price * item.quantity).toFixed(2)}
                          </p>
                          <p className="text-sm text-gray-500">
                            ${item.variant.price.toFixed(2)} each
                          </p>
                        </div>
                      </div>

                      {/* Stock Info */}
                      {item.variant.inventory < 10 && (
                        <p className="mt-2 text-sm text-amber-600">
                          Only {item.variant.inventory} left in stock
                        </p>
                      )}
                      {item.quantity >= item.variant.inventory && (
                        <p className="mt-2 text-sm text-amber-600">
                          Maximum quantity reached
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <Card className="sticky top-4">
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Discount Code */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Discount Code
                </label>
                {appliedDiscount ? (
                  <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium text-green-900">
                        {appliedDiscount.code}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveDiscount}
                      className="text-green-700 hover:text-green-900"
                    >
                      Remove
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <Input
                        type="text"
                        placeholder="Enter code"
                        value={discountCode}
                        onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            handleApplyDiscount();
                          }
                        }}
                        disabled={isApplyingDiscount}
                      />
                      <Button
                        variant="outline"
                        onClick={handleApplyDiscount}
                        disabled={isApplyingDiscount || !discountCode.trim()}
                      >
                        Apply
                      </Button>
                    </div>
                    {discountError && (
                      <p className="text-sm text-red-600">{discountError}</p>
                    )}
                  </>
                )}
              </div>

              <div className="border-t pt-4 space-y-2">
                {/* Subtotal */}
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">
                    Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})
                  </span>
                  <span className="font-medium text-gray-900">
                    ${subtotal.toFixed(2)}
                  </span>
                </div>

                {/* Discount */}
                {appliedDiscount && (
                  <div className="flex justify-between text-sm">
                    <span className="text-green-600">
                      Discount ({appliedDiscount.type === "PERCENTAGE"
                        ? `${appliedDiscount.value}%`
                        : `$${appliedDiscount.value}`})
                    </span>
                    <span className="font-medium text-green-600">
                      -${appliedDiscount.discountAmount.toFixed(2)}
                    </span>
                  </div>
                )}

                {/* Shipping Note */}
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Shipping</span>
                  <span className="text-gray-500">Calculated at checkout</span>
                </div>

                {/* Tax Note */}
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Tax</span>
                  <span className="text-gray-500">Calculated at checkout</span>
                </div>
              </div>

              {/* Total */}
              <div className="border-t pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-gray-900">Total</span>
                  <span className="text-2xl font-bold text-gray-900">
                    ${finalTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Checkout Button */}
              <Button
                className="w-full"
                size="lg"
                onClick={handleCheckout}
              >
                Proceed to Checkout
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>

              {/* Continue Shopping */}
              <Button
                variant="outline"
                className="w-full"
                onClick={() => router.push("/products")}
              >
                Continue Shopping
              </Button>

              {/* Security Note */}
              <p className="text-xs text-center text-gray-500 pt-2">
                Secure checkout powered by Stripe
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
