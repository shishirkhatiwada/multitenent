"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { adminApi } from "@/lib/api";
import {
  ArrowLeft,
  Store,
  User,
  Calendar,
  Package,
  ShoppingCart,
  DollarSign,
  CheckCircle,
  XCircle,
  Trash2,
} from "lucide-react";

interface StoreDetails {
  id: string;
  name: string;
  subdomain: string;
  customDomain: string | null;
  status: "ACTIVE" | "SUSPENDED" | "PENDING";
  owner: {
    id: string;
    email: string;
  };
  subscription: {
    tier: string;
    status: string;
    currentPeriodEnd: string;
  };
  _count: {
    products: number;
    orders: number;
    customers: number;
  };
  totalRevenue: number;
  createdAt: string;
  updatedAt: string;
}

export default function StoreDetailPage() {
  const params = useParams();
  const router = useRouter();
  const storeId = params.id as string;

  const [store, setStore] = useState<StoreDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStoreDetails();
  }, [storeId]);

  const fetchStoreDetails = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getStore(storeId);
      setStore(response.data.data);
    } catch (error) {
      console.error("Failed to fetch store details:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSuspend = async () => {
    if (!confirm("Are you sure you want to suspend this store?")) return;

    try {
      await adminApi.suspendStore(storeId);
      fetchStoreDetails();
    } catch (error) {
      console.error("Failed to suspend store:", error);
      alert("Failed to suspend store");
    }
  };

  const handleActivate = async () => {
    try {
      await adminApi.activateStore(storeId);
      fetchStoreDetails();
    } catch (error) {
      console.error("Failed to activate store:", error);
      alert("Failed to activate store");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this store? This action cannot be undone.")) return;

    try {
      await adminApi.deleteStore(storeId);
      router.push("/admin/stores");
    } catch (error) {
      console.error("Failed to delete store:", error);
      alert("Failed to delete store");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Store not found</p>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    const styles = {
      ACTIVE: "bg-green-100 text-green-800",
      SUSPENDED: "bg-red-100 text-red-800",
      PENDING: "bg-yellow-100 text-yellow-800",
    };

    return (
      <span className={`px-3 py-1 text-sm font-medium rounded-full ${styles[status as keyof typeof styles]}`}>
        {status}
      </span>
    );
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => router.push("/admin/stores")}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Back to Stores
        </button>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{store.name}</h1>
            <p className="text-gray-600 mt-2">
              {store.subdomain}.myapp.com
            </p>
          </div>
          <div className="flex items-center gap-3">
            {getStatusBadge(store.status)}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Actions</h2>
        <div className="flex flex-wrap gap-3">
          {store.status === "ACTIVE" ? (
            <button
              onClick={handleSuspend}
              className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
            >
              <XCircle className="h-4 w-4" />
              Suspend Store
            </button>
          ) : (
            <button
              onClick={handleActivate}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <CheckCircle className="h-4 w-4" />
              Activate Store
            </button>
          )}

          <button
            onClick={handleDelete}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            Delete Store
          </button>
        </div>
      </div>

      {/* Store Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Store Information
          </h2>
          <div className="space-y-4">
            <div className="flex items-start">
              <Store className="h-5 w-5 text-gray-400 mt-0.5 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-600">Store Name</p>
                <p className="text-gray-900">{store.name}</p>
              </div>
            </div>

            <div className="flex items-start">
              <User className="h-5 w-5 text-gray-400 mt-0.5 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-600">Owner</p>
                <p className="text-gray-900">{store.owner.email}</p>
              </div>
            </div>

            <div className="flex items-start">
              <Calendar className="h-5 w-5 text-gray-400 mt-0.5 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-600">Created</p>
                <p className="text-gray-900">
                  {new Date(store.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            {store.customDomain && (
              <div className="flex items-start">
                <Store className="h-5 w-5 text-gray-400 mt-0.5 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-600">Custom Domain</p>
                  <p className="text-gray-900">{store.customDomain}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Subscription
          </h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-600">Plan</p>
              <p className="text-2xl font-bold text-gray-900 capitalize">
                {store.subscription?.tier?.toLowerCase() || "Free"}
              </p>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-600">Status</p>
              <p className="text-gray-900 capitalize">
                {store.subscription?.status?.toLowerCase() || "Active"}
              </p>
            </div>

            {store.subscription?.currentPeriodEnd && (
              <div>
                <p className="text-sm font-medium text-gray-600">Renewal Date</p>
                <p className="text-gray-900">
                  {new Date(store.subscription.currentPeriodEnd).toLocaleDateString()}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Products</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {store._count?.products || 0}
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <Package className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Orders</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {store._count?.orders || 0}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <ShoppingCart className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Customers</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {store._count?.customers || 0}
              </p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <User className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Revenue</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                ${store.totalRevenue?.toLocaleString() || 0}
              </p>
            </div>
            <div className="p-3 bg-orange-100 rounded-lg">
              <DollarSign className="h-6 w-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
