"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft,
  Mail,
  Phone,
  Tag,
  X,
  Plus,
  ShoppingBag,
  Calendar,
  DollarSign,
  Edit2,
  Save,
} from "lucide-react";
import { customersApi } from "@/lib/api";
import type { Customer, Order } from "@/types";

export default function CustomerDetailPage() {
  const router = useRouter();
  const params = useParams();
  const customerId = params.id as string;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedCustomer, setEditedCustomer] = useState<Partial<Customer>>({});
  const [newTag, setNewTag] = useState("");
  const [newNote, setNewNote] = useState("");
  const [notes, setNotes] = useState<any[]>([]);

  useEffect(() => {
    if (customerId) {
      fetchCustomerData();
    }
  }, [customerId]);

  const fetchCustomerData = async () => {
    try {
      setLoading(true);
      const [customerRes, ordersRes, statsRes] = await Promise.all([
        customersApi.getById(customerId),
        customersApi.getOrders(customerId),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/customers/${customerId}/stats`, {
          headers: {
            Authorization: `Bearer ${getAccessToken()}`,
          },
        }).then((res) => res.json()),
      ]);

      if (customerRes.data.success) {
        const customerData = customerRes.data.data;
        setCustomer(customerData);
        setEditedCustomer(customerData);
        
        // Parse notes if they exist
        if (customerData.notes) {
          try {
            const parsedNotes = JSON.parse(customerData.notes);
            setNotes(Array.isArray(parsedNotes) ? parsedNotes : []);
          } catch {
            setNotes([]);
          }
        }
      }

      if (ordersRes.data.success) {
        setOrders(ordersRes.data.data.data || []);
      }

      if (statsRes.success) {
        setStats(statsRes.data);
      }
    } catch (error: any) {
      console.error("Failed to fetch customer data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getAccessToken = () => {
    if (typeof window !== "undefined") {
      const authStorage = localStorage.getItem("auth-storage");
      if (authStorage) {
        try {
          const { state } = JSON.parse(authStorage);
          return state?.tokens?.accessToken;
        } catch {
          return null;
        }
      }
    }
    return null;
  };

  const handleSaveCustomer = async () => {
    try {
      const response = await customersApi.update(customerId, {
        firstName: editedCustomer.firstName,
        lastName: editedCustomer.lastName,
        email: editedCustomer.email,
        phone: editedCustomer.phone,
      });

      if (response.data.success) {
        setCustomer(response.data.data);
        setIsEditing(false);
      }
    } catch (error: any) {
      console.error("Failed to update customer:", error);
      alert(error.message || "Failed to update customer");
    }
  };

  const handleAddTag = async () => {
    if (!newTag.trim()) return;

    try {
      const response = await customersApi.addTag(customerId, newTag.trim());
      if (response.data.success) {
        setCustomer(response.data.data);
        setNewTag("");
      }
    } catch (error: any) {
      console.error("Failed to add tag:", error);
      alert(error.message || "Failed to add tag");
    }
  };

  const handleRemoveTag = async (tag: string) => {
    try {
      const response = await customersApi.removeTag(customerId, tag);
      if (response.data.success) {
        setCustomer(response.data.data);
      }
    } catch (error: any) {
      console.error("Failed to remove tag:", error);
      alert(error.message || "Failed to remove tag");
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;

    try {
      const response = await customersApi.addNote(customerId, newNote.trim());
      if (response.data.success) {
        setCustomer(response.data.data);
        setNewNote("");
        
        // Parse updated notes
        if (response.data.data.notes) {
          try {
            const parsedNotes = JSON.parse(response.data.data.notes);
            setNotes(Array.isArray(parsedNotes) ? parsedNotes : []);
          } catch {
            setNotes([]);
          }
        }
      }
    } catch (error: any) {
      console.error("Failed to add note:", error);
      alert(error.message || "Failed to add note");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Customer not found
        </h2>
        <Button onClick={() => router.push("/dashboard/customers")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Customers
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/dashboard/customers")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {customer.firstName && customer.lastName
                ? `${customer.firstName} ${customer.lastName}`
                : customer.email}
            </h1>
            <p className="text-gray-600 mt-1">Customer Details</p>
          </div>
        </div>
        {!isEditing ? (
          <Button onClick={() => setIsEditing(true)}>
            <Edit2 className="h-4 w-4 mr-2" />
            Edit
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveCustomer}>
              <Save className="h-4 w-4 mr-2" />
              Save
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Customer Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Profile Information */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Profile Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">First Name</Label>
                {isEditing ? (
                  <Input
                    id="firstName"
                    value={editedCustomer.firstName || ""}
                    onChange={(e) =>
                      setEditedCustomer({
                        ...editedCustomer,
                        firstName: e.target.value,
                      })
                    }
                  />
                ) : (
                  <p className="mt-1 text-gray-900">
                    {customer.firstName || "—"}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="lastName">Last Name</Label>
                {isEditing ? (
                  <Input
                    id="lastName"
                    value={editedCustomer.lastName || ""}
                    onChange={(e) =>
                      setEditedCustomer({
                        ...editedCustomer,
                        lastName: e.target.value,
                      })
                    }
                  />
                ) : (
                  <p className="mt-1 text-gray-900">
                    {customer.lastName || "—"}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                {isEditing ? (
                  <Input
                    id="email"
                    type="email"
                    value={editedCustomer.email || ""}
                    onChange={(e) =>
                      setEditedCustomer({
                        ...editedCustomer,
                        email: e.target.value,
                      })
                    }
                  />
                ) : (
                  <div className="flex items-center gap-2 mt-1">
                    <Mail className="h-4 w-4 text-gray-400" />
                    <p className="text-gray-900">{customer.email}</p>
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                {isEditing ? (
                  <Input
                    id="phone"
                    value={editedCustomer.phone || ""}
                    onChange={(e) =>
                      setEditedCustomer({
                        ...editedCustomer,
                        phone: e.target.value,
                      })
                    }
                  />
                ) : (
                  <div className="flex items-center gap-2 mt-1">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <p className="text-gray-900">{customer.phone || "—"}</p>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Order History */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Order History
            </h2>
            {orders.length === 0 ? (
              <div className="text-center py-8">
                <ShoppingBag className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">No orders yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => router.push(`/orders/${order.id}`)}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <p className="font-medium text-gray-900">
                          #{order.orderNumber}
                        </p>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            order.status === "DELIVERED"
                              ? "bg-green-100 text-green-700"
                              : order.status === "CANCELLED"
                              ? "bg-red-100 text-red-700"
                              : order.status === "SHIPPED"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {new Date(order.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        ${order.total.toFixed(2)}
                      </p>
                      <p className="text-sm text-gray-600">
                        {order.items?.length || 0} items
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Notes Section */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Notes</h2>
            <div className="space-y-4">
              {/* Add Note */}
              <div className="flex gap-2">
                <Input
                  placeholder="Add a note about this customer..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      handleAddNote();
                    }
                  }}
                />
                <Button onClick={handleAddNote} disabled={!newNote.trim()}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {/* Notes List */}
              {notes.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  No notes yet
                </p>
              ) : (
                <div className="space-y-3">
                  {notes.map((note, index) => (
                    <div key={index} className="p-3 bg-gray-50 rounded-lg">
                      <p className="text-gray-900">{note.note}</p>
                      <p className="text-xs text-gray-500 mt-2">
                        {new Date(note.timestamp).toLocaleString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right Column - Stats and Tags */}
        <div className="space-y-6">
          {/* Stats */}
          {stats && (
            <Card className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Statistics
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="h-5 w-5 text-gray-400" />
                    <span className="text-gray-600">Total Orders</span>
                  </div>
                  <span className="font-semibold text-gray-900">
                    {stats.totalOrders}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-gray-400" />
                    <span className="text-gray-600">Total Spent</span>
                  </div>
                  <span className="font-semibold text-gray-900">
                    ${stats.totalSpent.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-gray-400" />
                    <span className="text-gray-600">Avg Order Value</span>
                  </div>
                  <span className="font-semibold text-gray-900">
                    ${stats.averageOrderValue.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-gray-400" />
                    <span className="text-gray-600">Customer Since</span>
                  </div>
                  <span className="font-semibold text-gray-900">
                    {new Date(customer.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
              </div>
            </Card>
          )}

          {/* Tags */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Tags</h2>
            <div className="space-y-4">
              {/* Add Tag */}
              <div className="flex gap-2">
                <Input
                  placeholder="Add a tag..."
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      handleAddTag();
                    }
                  }}
                />
                <Button onClick={handleAddTag} disabled={!newTag.trim()}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {/* Tags List */}
              {customer.tags && customer.tags.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {customer.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-700"
                    >
                      <Tag className="h-3 w-3" />
                      {tag}
                      <button
                        onClick={() => handleRemoveTag(tag)}
                        className="ml-1 hover:text-blue-900"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">
                  No tags yet
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
