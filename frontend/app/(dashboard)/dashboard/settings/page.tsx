"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Store as StoreIcon, 
  Globe, 
  CreditCard, 
  Save, 
  Loader2,
  ExternalLink,
  Crown,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { storesApi, subscriptionsApi } from "@/lib/api";
import { useAuthStore } from "@/stores";
import type { Store, Subscription, SubscriptionPlan } from "@/types";

export default function SettingsPage() {
  const { user } = useAuthStore();
  const [store, setStore] = useState<Store | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [upgrading, setUpgrading] = useState<string | null>(null);
  
  // Form state
  const [storeName, setStoreName] = useState("");
  const [customDomain, setCustomDomain] = useState("");

  // Load store data
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Get user's store - assuming user has a store associated
      // In a real app, you'd get the storeId from the user object or context
      if (user?.id) {
        // For now, we'll use a placeholder approach
        // In production, the backend should return the user's store
        const storeResponse = await storesApi.getById(user.id);
        if (storeResponse.data.success) {
          const storeData = storeResponse.data.data;
          setStore(storeData);
          setStoreName(storeData.name);
          setCustomDomain(storeData.customDomain || "");
        }
      }

      // Load subscription data
      const subResponse = await subscriptionsApi.getCurrent();
      if (subResponse.data.success) {
        setSubscription(subResponse.data.data);
      }

      // Load available plans
      const plansResponse = await subscriptionsApi.getPlans();
      if (plansResponse.data.success) {
        setPlans(plansResponse.data.data);
      }
    } catch (error: any) {
      console.error("Error loading settings:", error);
      // Don't show alert on initial load failure
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStoreInfo = async () => {
    if (!store) return;

    try {
      setSaving(true);
      await storesApi.update(store.id, {
        name: storeName,
        customDomain: customDomain || null,
      });
      alert("Store information updated successfully");
      await loadData();
    } catch (error: any) {
      console.error("Error saving store info:", error);
      alert(error.message || "Failed to save store information");
    } finally {
      setSaving(false);
    }
  };

  const handleUpgrade = async (tier: string) => {
    try {
      setUpgrading(tier);
      await subscriptionsApi.upgrade(tier);
      alert(`Successfully upgraded to ${tier} plan`);
      await loadData();
    } catch (error: any) {
      console.error("Error upgrading subscription:", error);
      alert(error.message || "Failed to upgrade subscription");
    } finally {
      setUpgrading(null);
    }
  };

  const handleCancelSubscription = async () => {
    if (!confirm("Are you sure you want to cancel your subscription? You will lose access to premium features at the end of your billing period.")) {
      return;
    }

    try {
      await subscriptionsApi.cancel();
      alert("Subscription cancelled. You will retain access until the end of your billing period.");
      await loadData();
    } catch (error: any) {
      console.error("Error cancelling subscription:", error);
      alert(error.message || "Failed to cancel subscription");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Store Settings</h1>
        <p className="text-gray-600 mt-2">
          Manage your store information, subscription, and payment methods
        </p>
      </div>

      {/* Store Information */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <StoreIcon className="h-5 w-5 text-gray-700" />
          <h2 className="text-xl font-semibold text-gray-900">Store Information</h2>
        </div>
        <p className="text-sm text-gray-600 mb-6">
          Basic information about your store
        </p>

        <div className="space-y-6">
          {/* Store Name */}
          <div className="space-y-2">
            <Label htmlFor="store-name">Store Name</Label>
            <Input
              id="store-name"
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="My Awesome Store"
            />
            <p className="text-xs text-gray-500">
              This is the name that appears in your store dashboard
            </p>
          </div>

          {/* Subdomain Display */}
          <div className="space-y-2">
            <Label>Store URL (Subdomain)</Label>
            <div className="flex items-center gap-2">
              <Input
                type="text"
                value={store?.subdomain || ""}
                disabled
                className="bg-gray-50"
              />
              <span className="text-sm text-gray-600">.myapp.com</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(`https://${store?.subdomain}.myapp.com`, "_blank")}
                className="flex items-center gap-1"
              >
                <ExternalLink className="h-4 w-4" />
                Visit
              </Button>
            </div>
            <p className="text-xs text-gray-500">
              Your subdomain cannot be changed after creation
            </p>
          </div>

          {/* Custom Domain */}
          <div className="space-y-2">
            <Label htmlFor="custom-domain">Custom Domain (Optional)</Label>
            <Input
              id="custom-domain"
              type="text"
              value={customDomain}
              onChange={(e) => setCustomDomain(e.target.value)}
              placeholder="www.mystore.com"
              disabled={subscription?.tier === "FREE"}
            />
            {subscription?.tier === "FREE" ? (
              <p className="text-xs text-amber-600 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                Upgrade to PRO plan to use a custom domain
              </p>
            ) : (
              <p className="text-xs text-gray-500">
                Contact support to verify and activate your custom domain
              </p>
            )}
          </div>

          {/* Store Status */}
          <div className="space-y-2">
            <Label>Store Status</Label>
            <div className="flex items-center gap-2">
              {store?.status === "ACTIVE" ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                  <CheckCircle2 className="h-4 w-4" />
                  Active
                </span>
              ) : store?.status === "SUSPENDED" ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm">
                  <AlertCircle className="h-4 w-4" />
                  Suspended
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm">
                  <AlertCircle className="h-4 w-4" />
                  Pending
                </span>
              )}
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end pt-4 border-t">
            <Button
              onClick={handleSaveStoreInfo}
              disabled={saving}
              className="flex items-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>

      {/* Subscription Management */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Crown className="h-5 w-5 text-gray-700" />
          <h2 className="text-xl font-semibold text-gray-900">Subscription Plan</h2>
        </div>
        <p className="text-sm text-gray-600 mb-6">
          Manage your subscription and billing
        </p>

        {/* Current Plan */}
        {subscription && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">
                  Current Plan: {subscription.tier}
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  Status: <span className="capitalize">{subscription.status.toLowerCase().replace('_', ' ')}</span>
                </p>
                <p className="text-sm text-gray-600">
                  Billing Period: {new Date(subscription.currentPeriodStart).toLocaleDateString()} - {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                </p>
                {subscription.cancelAtPeriodEnd && (
                  <p className="text-sm text-amber-600 mt-2 flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    Your subscription will be cancelled at the end of the billing period
                  </p>
                )}
              </div>
              {subscription.tier !== "FREE" && !subscription.cancelAtPeriodEnd && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCancelSubscription}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  Cancel Subscription
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Available Plans */}
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-900">Available Plans</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((plan) => {
              const isCurrentPlan = subscription?.tier === plan.tier;
              const canUpgrade = subscription && 
                ((subscription.tier === "FREE" && plan.tier !== "FREE") ||
                 (subscription.tier === "BASIC" && plan.tier === "PRO"));

              return (
                <div
                  key={plan.tier}
                  className={`border-2 rounded-lg p-6 ${
                    isCurrentPlan
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200"
                  }`}
                >
                  <div className="text-center mb-4">
                    <h4 className="text-xl font-bold text-gray-900">{plan.name}</h4>
                    <div className="mt-2">
                      <span className="text-3xl font-bold text-gray-900">
                        ${plan.price}
                      </span>
                      <span className="text-gray-600">/month</span>
                    </div>
                  </div>

                  <ul className="space-y-2 mb-6">
                    <li className="text-sm text-gray-600 flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>
                        {plan.features.maxProducts === -1 
                          ? "Unlimited products" 
                          : `Up to ${plan.features.maxProducts} products`}
                      </span>
                    </li>
                    <li className="text-sm text-gray-600 flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>
                        {plan.features.maxOrders === -1 
                          ? "Unlimited orders" 
                          : `Up to ${plan.features.maxOrders} orders`}
                      </span>
                    </li>
                    <li className="text-sm text-gray-600 flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>
                        {Math.round(plan.features.maxStorage / (1024 * 1024))}MB storage
                      </span>
                    </li>
                    {plan.features.advancedAnalytics && (
                      <li className="text-sm text-gray-600 flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span>Advanced analytics</span>
                      </li>
                    )}
                    {plan.features.customThemes && (
                      <li className="text-sm text-gray-600 flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span>Custom themes</span>
                      </li>
                    )}
                    {plan.features.aiFeatures && (
                      <li className="text-sm text-gray-600 flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span>AI features</span>
                      </li>
                    )}
                    {plan.features.customDomain && (
                      <li className="text-sm text-gray-600 flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span>Custom domain</span>
                      </li>
                    )}
                    {plan.features.prioritySupport && (
                      <li className="text-sm text-gray-600 flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span>Priority support</span>
                      </li>
                    )}
                  </ul>

                  {isCurrentPlan ? (
                    <Button
                      disabled
                      className="w-full"
                      variant="outline"
                    >
                      Current Plan
                    </Button>
                  ) : canUpgrade ? (
                    <Button
                      onClick={() => handleUpgrade(plan.tier)}
                      disabled={upgrading !== null}
                      className="w-full"
                    >
                      {upgrading === plan.tier ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Upgrading...
                        </>
                      ) : (
                        "Upgrade"
                      )}
                    </Button>
                  ) : (
                    <Button
                      disabled
                      variant="outline"
                      className="w-full"
                    >
                      Not Available
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Payment Methods */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <CreditCard className="h-5 w-5 text-gray-700" />
          <h2 className="text-xl font-semibold text-gray-900">Payment Methods</h2>
        </div>
        <p className="text-sm text-gray-600 mb-6">
          Configure payment methods for your store
        </p>

        <div className="space-y-4">
          {/* Stripe */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <CreditCard className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Stripe</h3>
                <p className="text-sm text-gray-600">Accept credit cards and digital wallets</p>
              </div>
            </div>
            <Button variant="outline" size="sm">
              Configure
            </Button>
          </div>

          {/* Khalti */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <CreditCard className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Khalti</h3>
                <p className="text-sm text-gray-600">Popular payment method in Nepal</p>
              </div>
            </div>
            <Button variant="outline" size="sm">
              Configure
            </Button>
          </div>

          {/* eSewa */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CreditCard className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">eSewa</h3>
                <p className="text-sm text-gray-600">Digital wallet for Nepal</p>
              </div>
            </div>
            <Button variant="outline" size="sm">
              Configure
            </Button>
          </div>

          {/* Cash on Delivery */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                <Globe className="h-6 w-6 text-gray-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Cash on Delivery</h3>
                <p className="text-sm text-gray-600">Accept cash payments on delivery</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-green-600 font-medium">Enabled</span>
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-500 mt-4">
          Payment method configuration requires API keys from the respective payment providers.
          Contact support for assistance with setup.
        </p>
      </Card>
    </div>
  );
}
