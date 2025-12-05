"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CreditCard, Truck, MapPin, ArrowLeft, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCart } from "@/hooks/useCart";
import { paymentsApi } from "@/lib/api";
import Image from "next/image";

// Validation schema for checkout form
const checkoutSchema = z.object({
  // Shipping Address
  shippingFirstName: z.string().min(1, "First name is required"),
  shippingLastName: z.string().min(1, "Last name is required"),
  shippingAddress1: z.string().min(1, "Address is required"),
  shippingAddress2: z.string().optional(),
  shippingCity: z.string().min(1, "City is required"),
  shippingState: z.string().min(1, "State/Province is required"),
  shippingPostalCode: z.string().min(1, "Postal code is required"),
  shippingCountry: z.string().min(1, "Country is required"),
  shippingPhone: z.string().min(1, "Phone number is required"),
  
  // Billing Address
  sameAsShipping: z.boolean().default(true),
  billingFirstName: z.string().optional(),
  billingLastName: z.string().optional(),
  billingAddress1: z.string().optional(),
  billingAddress2: z.string().optional(),
  billingCity: z.string().optional(),
  billingState: z.string().optional(),
  billingPostalCode: z.string().optional(),
  billingCountry: z.string().optional(),
  billingPhone: z.string().optional(),
  
  // Payment
  paymentMethod: z.enum(["STRIPE", "KHALTI", "ESEWA", "COD"]),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

export default function CheckoutPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { items, subtotal, itemCount, checkout } = useCart();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const discountCode = searchParams.get("discount") || undefined;

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      sameAsShipping: true,
      paymentMethod: "STRIPE",
      shippingCountry: "US",
      billingCountry: "US",
    },
  });

  const sameAsShipping = watch("sameAsShipping");

  // Redirect if cart is empty
  useEffect(() => {
    if (items.length === 0) {
      router.push("/cart");
    }
  }, [items, router]);

  // Calculate totals (simplified - in real app, these would come from backend)
  const shipping = 10.00; // Flat rate for demo
  const tax = subtotal * 0.08; // 8% tax for demo
  const finalTotal = subtotal + shipping + tax;

  const onSubmit = async (data: CheckoutFormData) => {
    setIsProcessing(true);
    setError("");

    try {
      // Prepare shipping address
      const shippingAddress = {
        firstName: data.shippingFirstName,
        lastName: data.shippingLastName,
        address1: data.shippingAddress1,
        address2: data.shippingAddress2 || "",
        city: data.shippingCity,
        state: data.shippingState,
        postalCode: data.shippingPostalCode,
        country: data.shippingCountry,
        phone: data.shippingPhone,
      };

      // Prepare billing address
      const billingAddress = data.sameAsShipping
        ? shippingAddress
        : {
            firstName: data.billingFirstName!,
            lastName: data.billingLastName!,
            address1: data.billingAddress1!,
            address2: data.billingAddress2 || "",
            city: data.billingCity!,
            state: data.billingState!,
            postalCode: data.billingPostalCode!,
            country: data.billingCountry!,
            phone: data.billingPhone!,
          };

      // Process checkout
      const result = await checkout({
        shippingAddress,
        billingAddress,
        paymentMethod: data.paymentMethod,
        discountCode,
      });

      if (result.success && result.order) {
        // Handle different payment methods
        if (data.paymentMethod === "STRIPE") {
          // Create Stripe payment intent
          await paymentsApi.createStripeIntent({
            amount: finalTotal,
            orderId: result.order.id,
          });

          // In a real app, redirect to Stripe checkout
          // For now, just redirect to success page
          router.push(`/order-success?orderId=${result.order.id}`);
        } else if (data.paymentMethod === "KHALTI") {
          // Initiate Khalti payment
          await paymentsApi.initiateKhalti({
            amount: finalTotal,
            orderId: result.order.id,
          });
          
          // Redirect to Khalti payment page
          // For now, just redirect to success page
          router.push(`/order-success?orderId=${result.order.id}`);
        } else if (data.paymentMethod === "ESEWA") {
          // Initiate eSewa payment
          await paymentsApi.initiateEsewa({
            amount: finalTotal,
            orderId: result.order.id,
          });
          
          // Redirect to eSewa payment page
          // For now, just redirect to success page
          router.push(`/order-success?orderId=${result.order.id}`);
        } else if (data.paymentMethod === "COD") {
          // COD doesn't require payment processing
          router.push(`/order-success?orderId=${result.order.id}`);
        }
      } else {
        setError(result.error || "Failed to process checkout");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred during checkout");
    } finally {
      setIsProcessing(false);
    }
  };

  if (items.length === 0) {
    return null; // Will redirect
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <Button
          variant="ghost"
          onClick={() => router.push("/cart")}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Cart
        </Button>
        <h1 className="text-3xl font-bold text-gray-900">Checkout</h1>
        <p className="text-gray-600 mt-2">
          Complete your order by providing your shipping and payment information
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Forms */}
          <div className="lg:col-span-2 space-y-6">
            {/* Shipping Address */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-5 w-5" />
                  Shipping Address
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="shippingFirstName">First Name *</Label>
                    <Input
                      id="shippingFirstName"
                      {...register("shippingFirstName")}
                      className={errors.shippingFirstName ? "border-red-500" : ""}
                    />
                    {errors.shippingFirstName && (
                      <p className="text-sm text-red-600 mt-1">
                        {errors.shippingFirstName.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="shippingLastName">Last Name *</Label>
                    <Input
                      id="shippingLastName"
                      {...register("shippingLastName")}
                      className={errors.shippingLastName ? "border-red-500" : ""}
                    />
                    {errors.shippingLastName && (
                      <p className="text-sm text-red-600 mt-1">
                        {errors.shippingLastName.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="shippingAddress1">Address Line 1 *</Label>
                  <Input
                    id="shippingAddress1"
                    {...register("shippingAddress1")}
                    placeholder="Street address, P.O. box"
                    className={errors.shippingAddress1 ? "border-red-500" : ""}
                  />
                  {errors.shippingAddress1 && (
                    <p className="text-sm text-red-600 mt-1">
                      {errors.shippingAddress1.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="shippingAddress2">Address Line 2</Label>
                  <Input
                    id="shippingAddress2"
                    {...register("shippingAddress2")}
                    placeholder="Apartment, suite, unit, building, floor, etc."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="shippingCity">City *</Label>
                    <Input
                      id="shippingCity"
                      {...register("shippingCity")}
                      className={errors.shippingCity ? "border-red-500" : ""}
                    />
                    {errors.shippingCity && (
                      <p className="text-sm text-red-600 mt-1">
                        {errors.shippingCity.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="shippingState">State/Province *</Label>
                    <Input
                      id="shippingState"
                      {...register("shippingState")}
                      className={errors.shippingState ? "border-red-500" : ""}
                    />
                    {errors.shippingState && (
                      <p className="text-sm text-red-600 mt-1">
                        {errors.shippingState.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="shippingPostalCode">Postal Code *</Label>
                    <Input
                      id="shippingPostalCode"
                      {...register("shippingPostalCode")}
                      className={errors.shippingPostalCode ? "border-red-500" : ""}
                    />
                    {errors.shippingPostalCode && (
                      <p className="text-sm text-red-600 mt-1">
                        {errors.shippingPostalCode.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="shippingCountry">Country *</Label>
                    <Input
                      id="shippingCountry"
                      {...register("shippingCountry")}
                      className={errors.shippingCountry ? "border-red-500" : ""}
                    />
                    {errors.shippingCountry && (
                      <p className="text-sm text-red-600 mt-1">
                        {errors.shippingCountry.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="shippingPhone">Phone Number *</Label>
                  <Input
                    id="shippingPhone"
                    type="tel"
                    {...register("shippingPhone")}
                    className={errors.shippingPhone ? "border-red-500" : ""}
                  />
                  {errors.shippingPhone && (
                    <p className="text-sm text-red-600 mt-1">
                      {errors.shippingPhone.message}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Billing Address */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Billing Address
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="sameAsShipping"
                    {...register("sameAsShipping")}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <Label htmlFor="sameAsShipping" className="cursor-pointer">
                    Same as shipping address
                  </Label>
                </div>

                {!sameAsShipping && (
                  <div className="space-y-4 pt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="billingFirstName">First Name *</Label>
                        <Input
                          id="billingFirstName"
                          {...register("billingFirstName")}
                        />
                      </div>
                      <div>
                        <Label htmlFor="billingLastName">Last Name *</Label>
                        <Input
                          id="billingLastName"
                          {...register("billingLastName")}
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="billingAddress1">Address Line 1 *</Label>
                      <Input
                        id="billingAddress1"
                        {...register("billingAddress1")}
                      />
                    </div>

                    <div>
                      <Label htmlFor="billingAddress2">Address Line 2</Label>
                      <Input
                        id="billingAddress2"
                        {...register("billingAddress2")}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="billingCity">City *</Label>
                        <Input id="billingCity" {...register("billingCity")} />
                      </div>
                      <div>
                        <Label htmlFor="billingState">State/Province *</Label>
                        <Input id="billingState" {...register("billingState")} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="billingPostalCode">Postal Code *</Label>
                        <Input
                          id="billingPostalCode"
                          {...register("billingPostalCode")}
                        />
                      </div>
                      <div>
                        <Label htmlFor="billingCountry">Country *</Label>
                        <Input
                          id="billingCountry"
                          {...register("billingCountry")}
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="billingPhone">Phone Number *</Label>
                      <Input
                        id="billingPhone"
                        type="tel"
                        {...register("billingPhone")}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment Method */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Payment Method
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {/* Stripe */}
                  <label className="flex items-center space-x-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      value="STRIPE"
                      {...register("paymentMethod")}
                      className="h-4 w-4"
                    />
                    <div className="flex-1">
                      <p className="font-medium">Credit/Debit Card</p>
                      <p className="text-sm text-gray-500">
                        Pay securely with Stripe
                      </p>
                    </div>
                    <CreditCard className="h-5 w-5 text-gray-400" />
                  </label>

                  {/* Khalti */}
                  <label className="flex items-center space-x-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      value="KHALTI"
                      {...register("paymentMethod")}
                      className="h-4 w-4"
                    />
                    <div className="flex-1">
                      <p className="font-medium">Khalti</p>
                      <p className="text-sm text-gray-500">
                        Pay with Khalti wallet
                      </p>
                    </div>
                  </label>

                  {/* eSewa */}
                  <label className="flex items-center space-x-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      value="ESEWA"
                      {...register("paymentMethod")}
                      className="h-4 w-4"
                    />
                    <div className="flex-1">
                      <p className="font-medium">eSewa</p>
                      <p className="text-sm text-gray-500">
                        Pay with eSewa wallet
                      </p>
                    </div>
                  </label>

                  {/* COD */}
                  <label className="flex items-center space-x-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      value="COD"
                      {...register("paymentMethod")}
                      className="h-4 w-4"
                    />
                    <div className="flex-1">
                      <p className="font-medium">Cash on Delivery</p>
                      <p className="text-sm text-gray-500">
                        Pay when you receive your order
                      </p>
                    </div>
                  </label>
                </div>

                {errors.paymentMethod && (
                  <p className="text-sm text-red-600">
                    {errors.paymentMethod.message}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}
          </div>

          {/* Right Column - Order Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Order Items */}
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {items.map((item) => {
                    const imageUrl =
                      item.product.images?.[0]?.url || "/placeholder-product.png";

                    return (
                      <div key={item.id} className="flex gap-3">
                        <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border">
                          <Image
                            src={imageUrl}
                            alt={item.product.title}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {item.product.title}
                          </p>
                          <p className="text-sm text-gray-500">
                            {item.variant.title}
                          </p>
                          <p className="text-sm text-gray-500">
                            Qty: {item.quantity}
                          </p>
                        </div>
                        <p className="text-sm font-medium text-gray-900">
                          ${(item.variant.price * item.quantity).toFixed(2)}
                        </p>
                      </div>
                    );
                  })}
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

                  {/* Shipping */}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Shipping</span>
                    <span className="font-medium text-gray-900">
                      ${shipping.toFixed(2)}
                    </span>
                  </div>

                  {/* Tax */}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Tax (8%)</span>
                    <span className="font-medium text-gray-900">
                      ${tax.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Total */}
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold text-gray-900">
                      Total
                    </span>
                    <span className="text-2xl font-bold text-gray-900">
                      ${finalTotal.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Place Order Button */}
                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <>Processing...</>
                  ) : (
                    <>
                      <Lock className="mr-2 h-5 w-5" />
                      Place Order
                    </>
                  )}
                </Button>

                {/* Security Note */}
                <p className="text-xs text-center text-gray-500">
                  Your payment information is secure and encrypted
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
