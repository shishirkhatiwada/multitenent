"use client";

import { useState } from "react";
import Link from "next/link";
import { useDiscounts } from "@/hooks/useDiscounts";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Tag,
  Percent,
  DollarSign,
  Truck,
  Calendar,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Discount } from "@/types";

export default function DiscountsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const {
    discounts,
    pagination,
    loading,
    error,
    fetchDiscounts,
    deleteDiscount,
  } = useDiscounts({
    page: currentPage,
    limit: 10,
    autoFetch: true,
  });

  // Filter discounts by search query (client-side)
  const filteredDiscounts = discounts?.filter((discount) => {
    if (!searchQuery) return true;
    return discount.code.toLowerCase().includes(searchQuery.toLowerCase());
  }) || [];

  const handleDelete = async (id: string, code: string) => {
    if (window.confirm(`Are you sure you want to delete discount code "${code}"?`)) {
      const result = await deleteDiscount(id);
      if (result.success) {
        fetchDiscounts({ page: currentPage, limit: 10 });
      }
    }
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    fetchDiscounts({ page: newPage, limit: 10 });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const getDiscountTypeIcon = (type: Discount["type"]) => {
    switch (type) {
      case "PERCENTAGE":
        return <Percent className="h-4 w-4" />;
      case "FIXED":
        return <DollarSign className="h-4 w-4" />;
      case "FREE_SHIPPING":
        return <Truck className="h-4 w-4" />;
      default:
        return <Tag className="h-4 w-4" />;
    }
  };

  const getDiscountTypeLabel = (type: Discount["type"]) => {
    switch (type) {
      case "PERCENTAGE":
        return "Percentage";
      case "FIXED":
        return "Fixed Amount";
      case "FREE_SHIPPING":
        return "Free Shipping";
      default:
        return type;
    }
  };

  const getDiscountTypeColor = (type: Discount["type"]) => {
    switch (type) {
      case "PERCENTAGE":
        return "bg-blue-100 text-blue-800";
      case "FIXED":
        return "bg-green-100 text-green-800";
      case "FREE_SHIPPING":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatDiscountValue = (discount: Discount) => {
    if (discount.type === "PERCENTAGE") {
      return `${discount.value}%`;
    } else if (discount.type === "FIXED") {
      return `$${discount.value}`;
    } else {
      return "Free Shipping";
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getDiscountStatus = (discount: Discount) => {
    const now = new Date();
    const startsAt = discount.startsAt ? new Date(discount.startsAt) : null;
    const endsAt = discount.endsAt ? new Date(discount.endsAt) : null;

    if (discount.maxUses && discount.usedCount >= discount.maxUses) {
      return { label: "Limit Reached", color: "bg-red-100 text-red-800" };
    }
    if (endsAt && now > endsAt) {
      return { label: "Expired", color: "bg-gray-100 text-gray-800" };
    }
    if (startsAt && now < startsAt) {
      return { label: "Scheduled", color: "bg-yellow-100 text-yellow-800" };
    }
    return { label: "Active", color: "bg-green-100 text-green-800" };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Discounts</h1>
          <p className="text-gray-600 mt-2">Create and manage discount codes</p>
        </div>
        <Link href="/dashboard/discounts/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Create Discount
          </Button>
        </Link>
      </div>

      {/* Search */}
      <Card className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            type="text"
            placeholder="Search discount codes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </Card>

      {/* Error Message */}
      {error && (
        <Card className="p-4 bg-red-50 border-red-200">
          <p className="text-red-800 text-sm">{error}</p>
        </Card>
      )}

      {/* Discounts Table */}
      <Card className="p-6">
        {loading && discounts.length === 0 ? (
          <div className="text-center py-12">
            <div className="animate-pulse text-gray-500">Loading discounts...</div>
          </div>
        ) : filteredDiscounts.length === 0 ? (
          <div className="text-center py-12">
            <Tag className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No discounts found
            </h3>
            <p className="text-gray-600 mb-6">
              {searchQuery
                ? "Try adjusting your search"
                : "Get started by creating your first discount code"}
            </p>
            <Link href="/dashboard/discounts/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Discount
              </Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Code
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Type
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Value
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Usage
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Valid Period
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Status
                  </th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredDiscounts.map((discount) => {
                  const status = getDiscountStatus(discount);
                  return (
                    <tr
                      key={discount.id}
                      className="border-b border-gray-100 hover:bg-gray-50"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-gray-100">
                            <Tag className="h-4 w-4 text-gray-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {discount.code}
                            </p>
                            {discount.autoApply && (
                              <p className="text-xs text-blue-600 mt-0.5">
                                Auto-apply
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${getDiscountTypeColor(
                            discount.type
                          )}`}
                        >
                          {getDiscountTypeIcon(discount.type)}
                          {getDiscountTypeLabel(discount.type)}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-sm font-medium text-gray-900">
                          {formatDiscountValue(discount)}
                        </p>
                        {discount.minPurchase && (
                          <p className="text-xs text-gray-500 mt-0.5">
                            Min: ${discount.minPurchase}
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1 text-sm text-gray-900">
                          <Users className="h-3 w-3 text-gray-400" />
                          <span>
                            {discount.usedCount}
                            {discount.maxUses ? ` / ${discount.maxUses}` : ""}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                          <Calendar className="h-3 w-3" />
                          <div>
                            <div>{formatDate(discount.startsAt)}</div>
                            <div className="text-gray-400">to</div>
                            <div>{formatDate(discount.endsAt)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.color}`}
                        >
                          {status.label}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/discounts/${discount.id}/edit`}>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(discount.id, discount.code)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.total > pagination.limit && (
          <div className="mt-6 flex items-center justify-between border-t pt-4">
            <div className="text-sm text-gray-700">
              Showing{" "}
              <span className="font-medium">
                {(pagination.page - 1) * pagination.limit + 1}
              </span>{" "}
              to{" "}
              <span className="font-medium">
                {Math.min(
                  pagination.page * pagination.limit,
                  pagination.total
                )}
              </span>{" "}
              of <span className="font-medium">{pagination.total}</span>{" "}
              discounts
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={!pagination.hasNext}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
