"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart, Menu, X, Search, User, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import { useThemeStore } from "@/stores/themeStore";
import { CartDrawer } from "./CartDrawer";

export function Header() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  
  const { items } = useCartStore();
  const { isAuthenticated, user } = useAuthStore();
  const { themeSettings } = useThemeStore();
  
  const cartItemCount = items.reduce((total, item) => total + item.quantity, 0);
  const storeName = user?.store?.name || themeSettings?.storeName || "Store";
  const storeInitial = storeName.charAt(0).toUpperCase();
  
  // Get theme colors or use defaults
  const primaryColor = themeSettings?.colors?.primary || "#FF5872";
  const secondaryColor = themeSettings?.colors?.secondary || "#111111";

  return (
    <header 
      className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60"
      style={{
        borderBottomColor: `${primaryColor}20`,
      }}
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2">
              <div 
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ backgroundColor: primaryColor }}
              >
                <span className="text-lg font-bold text-white">{storeInitial}</span>
              </div>
              <span 
                className="text-xl font-bold"
                style={{ color: secondaryColor }}
              >
                {storeName}
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link 
              href="/products" 
              className="text-sm font-medium transition-colors hover:text-primary"
              style={{ 
                color: secondaryColor,
                ['--tw-text-opacity' as any]: 0.7,
              }}
            >
              Products
            </Link>
            <Link 
              href="/collections" 
              className="text-sm font-medium transition-colors hover:text-primary"
              style={{ 
                color: secondaryColor,
                ['--tw-text-opacity' as any]: 0.7,
              }}
            >
              Collections
            </Link>
            <Link 
              href="/categories" 
              className="text-sm font-medium transition-colors hover:text-primary"
              style={{ 
                color: secondaryColor,
                ['--tw-text-opacity' as any]: 0.7,
              }}
            >
              Categories
            </Link>
            <Link 
              href="/about" 
              className="text-sm font-medium transition-colors hover:text-primary"
              style={{ 
                color: secondaryColor,
                ['--tw-text-opacity' as any]: 0.7,
              }}
            >
              About
            </Link>
          </nav>

          {/* Actions */}
          <div className="flex items-center space-x-4">
            {/* Search */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden md:flex"
              onClick={() => setSearchOpen(!searchOpen)}
            >
              <Search className="h-5 w-5" />
              <span className="sr-only">Search</span>
            </Button>

            {/* Wishlist */}
            {isAuthenticated && (
              <Button
                variant="ghost"
                size="icon"
                className="hidden md:flex"
                onClick={() => router.push("/account/wishlist")}
              >
                <Heart className="h-5 w-5" />
                <span className="sr-only">Wishlist</span>
              </Button>
            )}

            {/* Account */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden md:flex"
              onClick={() => router.push(isAuthenticated ? "/account" : "/login")}
            >
              <User className="h-5 w-5" />
              <span className="sr-only">Account</span>
            </Button>

            {/* Cart */}
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => setCartDrawerOpen(true)}
            >
              <ShoppingCart className="h-5 w-5" />
              {cartItemCount > 0 && (
                <span 
                  className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {cartItemCount}
                </span>
              )}
              <span className="sr-only">Cart</span>
            </Button>

            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
              <span className="sr-only">Toggle menu</span>
            </Button>
          </div>
        </div>

        {/* Search Bar (when open) */}
        {searchOpen && (
          <div className="py-4 border-t">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const query = (e.target as HTMLInputElement).value;
                    router.push(`/search?q=${encodeURIComponent(query)}`);
                    setSearchOpen(false);
                  }
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t bg-white">
          <div className="container mx-auto px-4 py-4 space-y-4">
            <Link
              href="/products"
              className="block py-2 text-base font-medium"
              style={{ color: secondaryColor }}
              onClick={() => setMobileMenuOpen(false)}
            >
              Products
            </Link>
            <Link
              href="/collections"
              className="block py-2 text-base font-medium"
              style={{ color: secondaryColor }}
              onClick={() => setMobileMenuOpen(false)}
            >
              Collections
            </Link>
            <Link
              href="/categories"
              className="block py-2 text-base font-medium"
              style={{ color: secondaryColor }}
              onClick={() => setMobileMenuOpen(false)}
            >
              Categories
            </Link>
            <Link
              href="/about"
              className="block py-2 text-base font-medium"
              style={{ color: secondaryColor }}
              onClick={() => setMobileMenuOpen(false)}
            >
              About
            </Link>
            <div className="pt-4 border-t space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => {
                  router.push("/search");
                  setMobileMenuOpen(false);
                }}
              >
                <Search className="mr-2 h-4 w-4" />
                Search
              </Button>
              {isAuthenticated && (
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => {
                    router.push("/account/wishlist");
                    setMobileMenuOpen(false);
                  }}
                >
                  <Heart className="mr-2 h-4 w-4" />
                  Wishlist
                </Button>
              )}
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => {
                  router.push(isAuthenticated ? "/account" : "/login");
                  setMobileMenuOpen(false);
                }}
              >
                <User className="mr-2 h-4 w-4" />
                {isAuthenticated ? "Account" : "Login"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      <CartDrawer isOpen={cartDrawerOpen} onClose={() => setCartDrawerOpen(false)} />
    </header>
  );
}
