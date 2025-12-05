"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useDiscounts } from "@/hooks/useDiscounts";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";

export default function EditDiscountPage() {
  const router = useRouter();
  const params = useParams();
  const discountId = params.id as string;

  const { getDiscount, updateDiscount, loading } = useDiscounts({
    autoFetch: false,
  });

  const [formData, setFormData] = useState({
    code: "",
    type: "PERCENTAGE" as "PERCENTAGE" | "FIXED" | "FREE_SHIPPING",
    value: "",
    minPurchase: "",
    maxUses: "",
    autoApply: false,
    startsAt: "",
    endsAt: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loadingDiscount, setLoadingDiscount] = useState(true);

  useEffect(() => {
    const loadDiscount = async () => {
      const result = await getDiscount(discountId);
      if (result.success && result.discount) {
        const discount = result.discount;
        
        // Format dates for datetime-local input
        const formatDateForInput = (dateString?: string) => {
          if (!dateString) return "";
          const date = new Date(dateString);
          return date.toISOString().slice(0, 16);
        };

        setFormData({
          code: discount.code,
          type: discount.type,
          value: discount.value.toString(),
          minPurchase: discount.minPurchase?.toString() || "",
          maxUses: discount.maxUses?.toString() || "",
          autoApply: discount.autoApply,
          startsAt: formatDateForInput(discount.startsAt),
          endsAt: formatDateForInput(discount.endsAt),
        });
      } else {
        setErrors({ load: result.error || "Failed to load discount" });
      }
      setLoadingDiscount(false);
    };

    loadDiscount();
  }, [discountId, getDiscount]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;

    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }

    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Code validation
    if (!formData.code.trim()) {
      newErrors.code = "Discount code is required";
    } else if (formData.code.length > 50) {
      newErrors.code = "Code must be 50 characters or less";
    }

    // Value validation
    if (!formData.value) {
      newErrors.value = "Value is required";
    } else {
      const valueNum = parseFloat(formData.value);
      if (isNaN(valueNum) || valueNum <= 0) {
        newErrors.value = "Value must be a positive number";
      } else if (formData.type === "PERCENTAGE" && valueNum > 100) {
        newErrors.value = "Percentage cannot exceed 100";
      }
    }

    // Min purchase validation
    if (formData.minPurchase) {
      const minPurchaseNum = parseFloat(formData.minPurchase);
      if (isNaN(minPurchaseNum) || minPurchaseNum < 0) {
        newErrors.minPurchase = "Minimum purchase must be a positive number";
      }
    }

    // Max uses validation
    if (formData.maxUses) {
      const maxUsesNum = parseInt(formData.maxUses);
      if (isNaN(maxUsesNum) || maxUsesNum <= 0) {
        newErrors.maxUses = "Max uses must be a positive integer";
      }
    }

    // Date validation
    if (formData.startsAt && formData.endsAt) {
      const startsAt = new Date(formData.startsAt);
      const endsAt = new Date(formData.endsAt);
      if (startsAt >= endsAt) {
        newErrors.endsAt = "End date must be after start date";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const discountData: any = {
      code: formData.code.toUpperCase(),
      type: formData.type,
      value: parseFloat(formData.value),
      autoApply: formData.autoApply,
    };

    if (formData.minPurchase) {
      discountData.minPurchase = parseFloat(formData.minPurchase);
    } else {
      discountData.minPurchase = null;
    }

    if (formData.maxUses) {
      discountData.maxUses = parseInt(formData.maxUses);
    } else {
      discountData.maxUses = null;
    }

    if (formData.startsAt) {
      discountData.startsAt = new Date(formData.startsAt).toISOString();
    } else {
      discountData.startsAt = null;
    }

    if (formData.endsAt) {
      discountData.endsAt = new Date(formData.endsAt).toISOString();
    } else {
      discountData.endsAt = null;
    }

    const result = await updateDiscount(discountId, discountData);

    if (result.success) {
      router.push("/dashboard/discounts");
    } else {
      setErrors({ submit: result.error || "Failed to update discount" });
    }
  };

  if (loadingDiscount) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (errors.load) {
    return (
      <div className="space-y-6">
        <Card className="p-12 text-center">
          <p className="text-red-600 mb-4">{errors.load}</p>
          <Link href="/discounts">
            <Button>Back to Discounts</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/discounts">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Edit Discount</h1>
          <p className="text-gray-600 mt-2">Update discount code details</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Discount Details
          </h2>

          <div className="space-y-4">
            {/* Discount Code */}
            <div>
              <Label htmlFor="code">
                Discount Code <span className="text-red-500">*</span>
              </Label>
              <Input
                id="code"
                name="code"
                type="text"
                value={formData.code}
                onChange={handleChange}
                placeholder="e.g., SUMMER2024"
                className={errors.code ? "border-red-500" : ""}
              />
              {errors.code && (
                <p className="text-sm text-red-600 mt-1">{errors.code}</p>
              )}
              <p className="text-sm text-gray-500 mt-1">
                Code will be converted to uppercase
              </p>
            </div>

            {/* Discount Type */}
            <div>
              <Label htmlFor="type">
                Discount Type <span className="text-red-500">*</span>
              </Label>
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="PERCENTAGE">Percentage Off</option>
                <option value="FIXED">Fixed Amount Off</option>
                <option value="FREE_SHIPPING">Free Shipping</option>
              </select>
            </div>

            {/* Discount Value */}
            <div>
              <Label htmlFor="value">
                {formData.type === "PERCENTAGE"
                  ? "Percentage"
                  : formData.type === "FIXED"
                  ? "Amount"
                  : "Shipping Value"}{" "}
                <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                {formData.type === "PERCENTAGE" && (
                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    %
                  </span>
                )}
                {(formData.type === "FIXED" ||
                  formData.type === "FREE_SHIPPING") && (
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    $
                  </span>
                )}
                <Input
                  id="value"
                  name="value"
                  type="number"
                  step="0.01"
                  min="0"
                  max={formData.type === "PERCENTAGE" ? "100" : undefined}
                  value={formData.value}
                  onChange={handleChange}
                  placeholder={
                    formData.type === "PERCENTAGE"
                      ? "e.g., 20"
                      : "e.g., 10.00"
                  }
                  className={`${errors.value ? "border-red-500" : ""} ${
                    formData.type === "PERCENTAGE" ? "pr-8" : "pl-8"
                  }`}
                />
              </div>
              {errors.value && (
                <p className="text-sm text-red-600 mt-1">{errors.value}</p>
              )}
            </div>

            {/* Minimum Purchase */}
            <div>
              <Label htmlFor="minPurchase">Minimum Purchase Amount</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                  $
                </span>
                <Input
                  id="minPurchase"
                  name="minPurchase"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.minPurchase}
                  onChange={handleChange}
                  placeholder="Optional"
                  className={`pl-8 ${
                    errors.minPurchase ? "border-red-500" : ""
                  }`}
                />
              </div>
              {errors.minPurchase && (
                <p className="text-sm text-red-600 mt-1">
                  {errors.minPurchase}
                </p>
              )}
              <p className="text-sm text-gray-500 mt-1">
                Leave empty for no minimum
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Usage Limits
          </h2>

          <div className="space-y-4">
            {/* Max Uses */}
            <div>
              <Label htmlFor="maxUses">Maximum Uses</Label>
              <Input
                id="maxUses"
                name="maxUses"
                type="number"
                min="1"
                value={formData.maxUses}
                onChange={handleChange}
                placeholder="Unlimited"
                className={errors.maxUses ? "border-red-500" : ""}
              />
              {errors.maxUses && (
                <p className="text-sm text-red-600 mt-1">{errors.maxUses}</p>
              )}
              <p className="text-sm text-gray-500 mt-1">
                Leave empty for unlimited uses
              </p>
            </div>

            {/* Auto Apply */}
            <div className="flex items-center gap-2">
              <input
                id="autoApply"
                name="autoApply"
                type="checkbox"
                checked={formData.autoApply}
                onChange={handleChange}
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <Label htmlFor="autoApply" className="cursor-pointer">
                Automatically apply to eligible orders
              </Label>
            </div>
            <p className="text-sm text-gray-500 ml-6">
              When enabled, this discount will be automatically applied to
              orders that meet the criteria
            </p>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Active Dates
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Start Date */}
            <div>
              <Label htmlFor="startsAt">Start Date</Label>
              <Input
                id="startsAt"
                name="startsAt"
                type="datetime-local"
                value={formData.startsAt}
                onChange={handleChange}
              />
              <p className="text-sm text-gray-500 mt-1">
                Leave empty to start immediately
              </p>
            </div>

            {/* End Date */}
            <div>
              <Label htmlFor="endsAt">End Date</Label>
              <Input
                id="endsAt"
                name="endsAt"
                type="datetime-local"
                value={formData.endsAt}
                onChange={handleChange}
                className={errors.endsAt ? "border-red-500" : ""}
              />
              {errors.endsAt && (
                <p className="text-sm text-red-600 mt-1">{errors.endsAt}</p>
              )}
              <p className="text-sm text-gray-500 mt-1">
                Leave empty for no expiration
              </p>
            </div>
          </div>
        </Card>

        {/* Submit Error */}
        {errors.submit && (
          <Card className="p-4 bg-red-50 border-red-200">
            <p className="text-red-800 text-sm">{errors.submit}</p>
          </Card>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-4">
          <Link href="/discounts">
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={loading}>
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
