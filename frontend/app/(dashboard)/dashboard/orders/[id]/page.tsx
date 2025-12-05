"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft,
  Package,
  Truck,
  CheckCircle,
  XCircle,
  Clock,
  DollarSign,
  User,
  MapPin,
  CreditCard,
  FileText,
  AlertCircle,
} from "lucide-react";
import { useOrders } from "@/hooks/useOrders";
import type { Order } from "@/types";

const ORDER_STATUS_CONFIG = {
  PENDING: { label: "Pending", color: "bg-yellow-100 text-yellow-800", icon: Clock },
  PAID: { label: "Paid", color: "bg-blue-100 text-blue-800", icon: DollarSign },
  PROCESSING: { label: "Processing", color: "bg-purple-100 text-purple-800", icon: Package },
  SHIPPED: { label: "Shipped", color: "bg-indigo-100 text-indigo-800", icon: Truck },
  DELIVERED: { label: "Delivered", color: "bg-green-100 text-green-800", icon: CheckCircle },
  CANCELLED: { label: "Cancelled", color: "bg-red-100 text-red-800", icon: XCircle },
  REFUNDED: { label: "Refunded", color: "bg-gray-100 text-gray-800", icon: XCircle },
};

export default function OrderDetailPage() {
  const router = useRouter();
  const params = useParams();
  const orderId = params.id as string;

  const { getOrder, shipOrder, cancelOrder, refundOrder, deliverOrder, loading } = useOrders({
    autoFetch: false,
  });

  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showRefundDialog, setShowRefundDialog] = useState(false);
  const [showShipDialog, setShowShipDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");

  useEffect(() => {
    loadOrder();
  }, [orderId]);

  const loadOrder = async () => {
    const result = await getOrder(orderId);
    if (result.success && result.order) {
      setOrder(result.order);
      setRefundAmount(result.order.total.toString());
    } else {
      setError(result.error || "Failed to load order");
    }
  };

  const handleShip = async () => {
    if (!order) return;
    
    setActionLoading(true);
    const result = await shipOrder(order.id, trackingNumber || undefined);
    setActionLoading(false);

    if (result.success && result.order) {
      setOrder(result.order);
      setShowShipDialog(false);
      setTrackingNumber("");
    } else {
      alert(result.error || "Failed to ship order");
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    
    setActionLoading(true);
    const result = await cancelOrder(order.id, cancelReason || undefined);
    setActionLoading(false);

    if (result.success && result.order) {
      setOrder(result.order);
      setShowCancelDialog(false);
      setCancelReason("");
    } else {
      alert(result.error || "Failed to cancel order");
    }
  };

  const handleRefund = async () => {
    if (!order) return;
    
    const amount = parseFloat(refundAmount);
    if (isNaN(amount) || amount <= 0 || amount > order.total) {
      alert("Invalid refund amount");
      return;
    }

    setActionLoading(true);
    const result = await refundOrder(order.id, amount, refundReason || undefined);
    setActionLoading(false);

    if (result.success && result.order) {
      setOrder(result.order);
      setShowRefundDialog(false);
      setRefundAmount("");
      setRefundReason("");
    } else {
      alert(result.error || "Failed to refund order");
    }
  };

  const handleDeliver = async () => {
    if (!order) return;
    
    if (!confirm("Mark this order as delivered?")) return;

    setActionLoading(true);
    const result = await deliverOrder(order.id);
    setActionLoading(false);

    if (result.success && result.order) {
      setOrder(result.order);
    } else {
      alert(result.error || "Failed to mark order as delivered");
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusBadge = (status: Order["status"]) => {
    const config = ORDER_STATUS_CONFIG[status];
    const Icon = config.icon;
    
    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
        <Icon className="h-4 w-4" />
        {config.label}
      </span>
    );
  };

  const canShip = order?.status === "PAID" || order?.status === "PROCESSING";
  const canCancel = order?.status === "PENDING" || order?.status === "PAID" || order?.status === "PROCESSING";
  const canRefund = order?.status === "PAID" || order?.status === "DELIVERED";
  const canDeliver = order?.status === "SHIPPED";

  if (loading || !order) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading order...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600">{error}</p>
          <Button onClick={() => router.push("/dashboard/orders")} className="mt-4">
            Back to Orders
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/dashboard/orders")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Order {order.orderNumber}
            </h1>
            <p className="text-gray-600 mt-1">
              Placed on {formatDate(order.createdAt)}
            </p>
          </div>
        </div>
        <div>{getStatusBadge(order.status)}</div>
      </div>

      {/* Action Buttons */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-2">
          {canShip && (
            <Button
              onClick={() => setShowShipDialog(true)}
              disabled={actionLoading}
            >
              <Truck className="h-4 w-4 mr-2" />
              Mark as Shipped
            </Button>
          )}
          {canDeliver && (
            <Button
              onClick={handleDeliver}
              disabled={actionLoading}
              variant="outline"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Mark as Delivered
            </Button>
          )}
          {canCancel && (
            <Button
              onClick={() => setShowCancelDialog(true)}
              disabled={actionLoading}
              variant="outline"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Cancel Order
            </Button>
          )}
          {canRefund && (
            <Button
              onClick={() => setShowRefundDialog(true)}
              disabled={actionLoading}
              variant="outline"
            >
              <DollarSign className="h-4 w-4 mr-2" />
              Refund
            </Button>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items */}
          <Card>
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Package className="h-5 w-5" />
                Order Items
              </h2>
            </div>
            <div className="divide-y">
              {order.items?.map((item) => (
                <div key={item.id} className="p-6 flex gap-4">
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">
                      {item.variant?.title || "Product"}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                      SKU: {item.variant?.sku}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      Quantity: {item.quantity}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">
                      {formatCurrency(item.price)} × {item.quantity}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      {formatCurrency(item.total)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Customer Information */}
          <Card>
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <User className="h-5 w-5" />
                Customer Information
              </h2>
            </div>
            <div className="p-6 space-y-4">
              {order.customer ? (
                <>
                  <div>
                    <p className="text-sm text-gray-600">Name</p>
                    <p className="font-medium">
                      {order.customer.firstName} {order.customer.lastName}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-medium">{order.customer.email}</p>
                  </div>
                  {order.customer.phone && (
                    <div>
                      <p className="text-sm text-gray-600">Phone</p>
                      <p className="font-medium">{order.customer.phone}</p>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-gray-600">Guest checkout</p>
              )}
            </div>
          </Card>

          {/* Shipping Address */}
          <Card>
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Shipping Address
              </h2>
            </div>
            <div className="p-6">
              <p className="font-medium">
                {order.shippingAddress.firstName} {order.shippingAddress.lastName}
              </p>
              <p className="text-gray-600 mt-2">
                {order.shippingAddress.address1}
              </p>
              {order.shippingAddress.address2 && (
                <p className="text-gray-600">{order.shippingAddress.address2}</p>
              )}
              <p className="text-gray-600">
                {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                {order.shippingAddress.postalCode}
              </p>
              <p className="text-gray-600">{order.shippingAddress.country}</p>
              <p className="text-gray-600 mt-2">{order.shippingAddress.phone}</p>
            </div>
          </Card>

          {/* Notes */}
          {order.notes && (
            <Card>
              <div className="p-6 border-b">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Order Notes
                </h2>
              </div>
              <div className="p-6">
                <p className="text-gray-700">{order.notes}</p>
              </div>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Order Summary */}
          <Card>
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold">Order Summary</h2>
            </div>
            <div className="p-6 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal</span>
                <span className="font-medium">{formatCurrency(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Discount</span>
                  <span className="font-medium text-green-600">
                    -{formatCurrency(order.discount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Shipping</span>
                <span className="font-medium">{formatCurrency(order.shipping)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Tax</span>
                <span className="font-medium">{formatCurrency(order.tax)}</span>
              </div>
              <div className="pt-3 border-t flex justify-between">
                <span className="font-semibold">Total</span>
                <span className="font-semibold text-lg">
                  {formatCurrency(order.total)}
                </span>
              </div>
            </div>
          </Card>

          {/* Payment Information */}
          <Card>
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Payment
              </h2>
            </div>
            <div className="p-6 space-y-3">
              <div>
                <p className="text-sm text-gray-600">Payment Method</p>
                <p className="font-medium">{order.paymentMethod}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Payment Status</p>
                <p className={`font-medium ${
                  order.paymentStatus === "PAID"
                    ? "text-green-600"
                    : order.paymentStatus === "FAILED"
                    ? "text-red-600"
                    : "text-yellow-600"
                }`}>
                  {order.paymentStatus}
                </p>
              </div>
            </div>
          </Card>

          {/* Order Timeline */}
          <Card>
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold">Order Timeline</h2>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                  </div>
                  <div>
                    <p className="font-medium text-sm">Order Placed</p>
                    <p className="text-xs text-gray-500">
                      {formatDate(order.createdAt)}
                    </p>
                  </div>
                </div>
                
                {order.status !== "PENDING" && order.status !== "CANCELLED" && (
                  <div className="flex gap-3">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                        <DollarSign className="h-4 w-4 text-blue-600" />
                      </div>
                    </div>
                    <div>
                      <p className="font-medium text-sm">Payment Confirmed</p>
                      <p className="text-xs text-gray-500">
                        {formatDate(order.updatedAt)}
                      </p>
                    </div>
                  </div>
                )}

                {(order.status === "SHIPPED" || order.status === "DELIVERED") && (
                  <div className="flex gap-3">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                        <Truck className="h-4 w-4 text-indigo-600" />
                      </div>
                    </div>
                    <div>
                      <p className="font-medium text-sm">Order Shipped</p>
                      <p className="text-xs text-gray-500">
                        {formatDate(order.updatedAt)}
                      </p>
                    </div>
                  </div>
                )}

                {order.status === "DELIVERED" && (
                  <div className="flex gap-3">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      </div>
                    </div>
                    <div>
                      <p className="font-medium text-sm">Order Delivered</p>
                      <p className="text-xs text-gray-500">
                        {formatDate(order.updatedAt)}
                      </p>
                    </div>
                  </div>
                )}

                {order.status === "CANCELLED" && (
                  <div className="flex gap-3">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                        <XCircle className="h-4 w-4 text-red-600" />
                      </div>
                    </div>
                    <div>
                      <p className="font-medium text-sm">Order Cancelled</p>
                      <p className="text-xs text-gray-500">
                        {formatDate(order.updatedAt)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Ship Dialog */}
      {showShipDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <div className="p-6 border-b">
              <h3 className="text-lg font-semibold">Mark Order as Shipped</h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <Label htmlFor="tracking">Tracking Number (Optional)</Label>
                <Input
                  id="tracking"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Enter tracking number"
                />
              </div>
            </div>
            <div className="p-6 border-t flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowShipDialog(false);
                  setTrackingNumber("");
                }}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button onClick={handleShip} disabled={actionLoading}>
                {actionLoading ? "Processing..." : "Mark as Shipped"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Cancel Dialog */}
      {showCancelDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <div className="p-6 border-b">
              <h3 className="text-lg font-semibold">Cancel Order</h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <Label htmlFor="cancelReason">Reason (Optional)</Label>
                <Input
                  id="cancelReason"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Enter cancellation reason"
                />
              </div>
              <p className="text-sm text-gray-600">
                This will cancel the order and restore inventory if applicable.
              </p>
            </div>
            <div className="p-6 border-t flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowCancelDialog(false);
                  setCancelReason("");
                }}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCancel}
                disabled={actionLoading}
                variant="destructive"
              >
                {actionLoading ? "Processing..." : "Cancel Order"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Refund Dialog */}
      {showRefundDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <div className="p-6 border-b">
              <h3 className="text-lg font-semibold">Refund Order</h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <Label htmlFor="refundAmount">Refund Amount</Label>
                <Input
                  id="refundAmount"
                  type="number"
                  step="0.01"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  placeholder="Enter refund amount"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Maximum: {formatCurrency(order.total)}
                </p>
              </div>
              <div>
                <Label htmlFor="refundReason">Reason (Optional)</Label>
                <Input
                  id="refundReason"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Enter refund reason"
                />
              </div>
            </div>
            <div className="p-6 border-t flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowRefundDialog(false);
                  setRefundAmount(order.total.toString());
                  setRefundReason("");
                }}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button onClick={handleRefund} disabled={actionLoading}>
                {actionLoading ? "Processing..." : "Process Refund"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
