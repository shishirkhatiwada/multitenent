"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { useAnalytics } from "@/hooks/useAnalytics";
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  Users,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState<{
    startDate: string;
    endDate: string;
  }>({
    startDate: getDefaultStartDate(),
    endDate: new Date().toISOString().split("T")[0],
  });

  const [revenueInterval, setRevenueInterval] = useState<"day" | "week" | "month">("day");
  const [revenueData, setRevenueData] = useState<any[]>([]);

  const {
    overview,
    trendingProducts,
    loading,
    error,
    fetchRevenue,
  } = useAnalytics({
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
    autoFetch: true,
  });

  // Fetch revenue data when interval changes
  useEffect(() => {
    const loadRevenue = async () => {
      const result = await fetchRevenue({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        groupBy: revenueInterval,
      });
      if (result.success && result.data) {
        setRevenueData(result.data);
      }
    };
    loadRevenue();
  }, [dateRange, revenueInterval, fetchRevenue]);

  const handleDateRangeChange = (range: string) => {
    const endDate = new Date().toISOString().split("T")[0];
    let startDate = "";

    switch (range) {
      case "7d":
        startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0];
        break;
      case "30d":
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0];
        break;
      case "90d":
        startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0];
        break;
      case "1y":
        startDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0];
        break;
      default:
        startDate = getDefaultStartDate();
    }

    setDateRange({ startDate, endDate });
  };

  if (loading && !overview) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-600 mt-2">Loading analytics data...</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-6 animate-pulse">
              <div className="h-20 bg-gray-200 rounded"></div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
          <p className="text-red-600 mt-2">Error: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-600 mt-2">
            Track your store performance and insights
          </p>
        </div>

        {/* Date Range Selector */}
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-gray-500" />
          <select
            value={
              dateRange.startDate === getDefaultStartDate() &&
              dateRange.endDate === new Date().toISOString().split("T")[0]
                ? "30d"
                : "custom"
            }
            onChange={(e) => handleDateRangeChange(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
            <option value="custom">Custom range</option>
          </select>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Sales"
          value={`$${overview?.totalSales?.toFixed(2) || "0.00"}`}
          icon={<DollarSign className="h-6 w-6" />}
          trend={null}
          color="blue"
        />
        <MetricCard
          title="Total Orders"
          value={overview?.totalOrders?.toString() || "0"}
          icon={<ShoppingCart className="h-6 w-6" />}
          trend={null}
          color="green"
        />
        <MetricCard
          title="Conversion Rate"
          value={`${overview?.conversionRate?.toFixed(2) || "0.00"}%`}
          icon={<TrendingUp className="h-6 w-6" />}
          trend={null}
          color="purple"
        />
        <MetricCard
          title="Avg Order Value"
          value={`$${overview?.averageOrderValue?.toFixed(2) || "0.00"}`}
          icon={<Users className="h-6 w-6" />}
          trend={null}
          color="orange"
        />
      </div>

      {/* Revenue Chart */}
      <Card className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Revenue Over Time</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setRevenueInterval("day")}
              className={`px-3 py-1 rounded-lg text-sm font-medium ${
                revenueInterval === "day"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Daily
            </button>
            <button
              onClick={() => setRevenueInterval("week")}
              className={`px-3 py-1 rounded-lg text-sm font-medium ${
                revenueInterval === "week"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Weekly
            </button>
            <button
              onClick={() => setRevenueInterval("month")}
              className={`px-3 py-1 rounded-lg text-sm font-medium ${
                revenueInterval === "month"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Monthly
            </button>
          </div>
        </div>
        <RevenueChart data={revenueData} />
      </Card>

      {/* Trending Products Table */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">
          Trending Products
        </h2>
        <TrendingProductsTable products={trendingProducts || []} />
      </Card>
    </div>
  );
}

// Helper function to get default start date (30 days ago)
function getDefaultStartDate(): string {
  return new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];
}

// Metric Card Component
interface MetricCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend: { value: number; isPositive: boolean } | null;
  color: "blue" | "green" | "purple" | "orange";
}

function MetricCard({ title, value, icon, trend, color }: MetricCardProps) {
  const colorClasses = {
    blue: "bg-blue-100 text-blue-600",
    green: "bg-green-100 text-green-600",
    purple: "bg-purple-100 text-purple-600",
    orange: "bg-orange-100 text-orange-600",
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
          {trend && (
            <div className="flex items-center mt-2">
              {trend.isPositive ? (
                <ArrowUpRight className="h-4 w-4 text-green-600" />
              ) : (
                <ArrowDownRight className="h-4 w-4 text-red-600" />
              )}
              <span
                className={`text-sm font-medium ${
                  trend.isPositive ? "text-green-600" : "text-red-600"
                }`}
              >
                {Math.abs(trend.value)}%
              </span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>{icon}</div>
      </div>
    </Card>
  );
}

// Revenue Chart Component
interface RevenueChartProps {
  data: Array<{ date: string; revenue: number; orderCount: number }>;
}

function RevenueChart({ data }: RevenueChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500">
        No revenue data available for the selected period
      </div>
    );
  }

  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);
  const chartHeight = 250;

  return (
    <div className="space-y-4">
      <div className="relative h-64">
        <svg
          className="w-full h-full"
          viewBox={`0 0 ${data.length * 50} ${chartHeight}`}
          preserveAspectRatio="none"
        >
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => (
            <line
              key={i}
              x1="0"
              y1={chartHeight * (1 - ratio)}
              x2={data.length * 50}
              y2={chartHeight * (1 - ratio)}
              stroke="#e5e7eb"
              strokeWidth="1"
            />
          ))}

          {/* Bars */}
          {data.map((point, index) => {
            const barHeight = (point.revenue / maxRevenue) * chartHeight;
            const barWidth = 30;
            const x = index * 50 + 10;
            const y = chartHeight - barHeight;

            return (
              <g key={index}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  fill="#3b82f6"
                  className="hover:fill-blue-700 transition-colors cursor-pointer"
                  rx="4"
                />
                <title>
                  {point.date}: ${point.revenue.toFixed(2)} ({point.orderCount}{" "}
                  orders)
                </title>
              </g>
            );
          })}
        </svg>

        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-gray-500 -ml-12">
          <span>${maxRevenue.toFixed(0)}</span>
          <span>${(maxRevenue * 0.75).toFixed(0)}</span>
          <span>${(maxRevenue * 0.5).toFixed(0)}</span>
          <span>${(maxRevenue * 0.25).toFixed(0)}</span>
          <span>$0</span>
        </div>
      </div>

      {/* X-axis labels */}
      <div className="flex justify-between text-xs text-gray-500 px-2">
        {data.map((point, index) => {
          // Show every nth label to avoid crowding
          const showLabel =
            data.length <= 7 ||
            index === 0 ||
            index === data.length - 1 ||
            index % Math.ceil(data.length / 7) === 0;

          return (
            <span key={index} className={showLabel ? "" : "invisible"}>
              {formatDate(point.date)}
            </span>
          );
        })}
      </div>
    </div>
  );
}

// Trending Products Table Component
interface TrendingProductsTableProps {
  products: Array<{
    productId: string;
    productTitle: string;
    productSlug: string;
    totalSales: number;
    orderCount: number;
    revenue: number;
  }>;
}

function TrendingProductsTable({ products }: TrendingProductsTableProps) {
  if (!products || products.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No trending products data available
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
              Rank
            </th>
            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
              Product
            </th>
            <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
              Units Sold
            </th>
            <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
              Orders
            </th>
            <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
              Revenue
            </th>
          </tr>
        </thead>
        <tbody>
          {products.map((product, index) => (
            <tr
              key={product.productId}
              className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
            >
              <td className="py-3 px-4">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 text-gray-700 font-semibold text-sm">
                  {index + 1}
                </div>
              </td>
              <td className="py-3 px-4">
                <div className="font-medium text-gray-900">
                  {product.productTitle}
                </div>
                <div className="text-sm text-gray-500">{product.productSlug}</div>
              </td>
              <td className="py-3 px-4 text-right font-medium text-gray-900">
                {product.totalSales}
              </td>
              <td className="py-3 px-4 text-right text-gray-700">
                {product.orderCount}
              </td>
              <td className="py-3 px-4 text-right font-semibold text-gray-900">
                ${product.revenue.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Helper function to format date
function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const month = date.toLocaleDateString("en-US", { month: "short" });
  const day = date.getDate();
  return `${month} ${day}`;
}
