"use client";

import { useEffect, useState } from "react";
import { useAuth, useOrders } from "@/hooks";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Package, ChevronRight } from "lucide-react";
import type { Order } from "@/types";

export default function OrdersPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const { orders, pagination, loading, error, fetchOrders } = useOrders({ autoFetch: false });
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
    } else {
      setIsInitializing(false);
      fetchOrders();
    }
  }, [isAuthenticated, router, fetchOrders]);

  const getStatusBadge = (status: Order["status"]) => {
    const styles = {
      PENDING: "bg-yellow-100 text-yellow-800 px-2.5 py-0.5 rounded-full text-xs font-semibold",
      PAID: "bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full text-xs font-semibold",
      PROCESSING: "bg-purple-100 text-purple-800 px-2.5 py-0.5 rounded-full text-xs font-semibold",
      SHIPPED: "bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full text-xs font-semibold",
      DELIVERED: "bg-green-100 text-green-800 px-2.5 py-0.5 rounded-full text-xs font-semibold",
      CANCELLED: "bg-red-100 text-red-800 px-2.5 py-0.5 rounded-full text-xs font-semibold",
      REFUNDED: "bg-gray-100 text-gray-800 px-2.5 py-0.5 rounded-full text-xs font-semibold",
    };
    return styles[status] || "bg-gray-100 text-gray-800 px-2.5 py-0.5 rounded-full text-xs font-semibold";
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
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
          <h1 className="text-3xl font-bold mb-2">Order History</h1>
          <p className="text-gray-600">
            View and track all your orders
          </p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading orders...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-600">{error}</p>
              <Button
                onClick={() => fetchOrders()}
                className="mt-4"
                variant="outline"
              >
                Try Again
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {!loading && !error && orders.length === 0 && (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-12">
                <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No orders yet</h3>
                <p className="text-gray-600 mb-6">
                  You haven't placed any orders yet. Start shopping to see your orders here.
                </p>
                <Link href="/products">
                  <Button>Start Shopping</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Orders List */}
        {!loading && !error && orders.length > 0 && (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card key={order.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">
                        Order #{order.orderNumber}
                      </CardTitle>
                      <CardDescription>
                        Placed on {formatDate(order.createdAt)}
                      </CardDescription>
                    </div>
                    <span className={getStatusBadge(order.status)}>
                      {order.status}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Order Items */}
                    <div>
                      <h4 className="font-medium mb-2">Items ({order.items.length})</h4>
                      <div className="space-y-2">
                        {order.items.slice(0, 2).map((item) => (
                          <div key={item.id} className="flex items-center justify-between text-sm">
                            <span className="text-gray-600">
                              {item.variant?.title || "Product"} × {item.quantity}
                            </span>
                            <span className="font-medium">
                              {formatCurrency(item.total)}
                            </span>
                          </div>
                        ))}
                        {order.items.length > 2 && (
                          <p className="text-sm text-gray-500">
                            +{order.items.length - 2} more item(s)
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Order Total */}
                    <div className="border-t pt-4">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">Total</span>
                        <span className="font-bold text-lg">
                          {formatCurrency(order.total)}
                        </span>
                      </div>
                    </div>

                    {/* Payment Method */}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Payment Method</span>
                      <span className="font-medium">{order.paymentMethod}</span>
                    </div>

                    {/* View Details Button */}
                    <Link href={`/account/orders/${order.id}`}>
                      <Button variant="outline" className="w-full flex items-center justify-center gap-2">
                        View Details
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && orders.length > 0 && (
          <div className="mt-8 flex items-center justify-between">
            <p className="text-sm text-gray-600">
              Showing {orders.length} of {pagination.total} orders
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={pagination.page === 1}
                onClick={() => fetchOrders({ page: pagination.page - 1 })}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={!pagination.hasNext}
                onClick={() => fetchOrders({ page: pagination.page + 1 })}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
