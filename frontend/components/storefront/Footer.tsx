"use client";

import Link from "next/link";
import { Facebook, Twitter, Instagram, Mail, Phone, MapPin } from "lucide-react";
import { useThemeStore } from "@/stores/themeStore";

export function Footer() {
  const { themeSettings } = useThemeStore();
  
  // Get theme colors or use defaults
  const primaryColor = themeSettings?.colors?.primary || "#FF5872";
  const secondaryColor = themeSettings?.colors?.secondary || "#111111";
  
  const currentYear = new Date().getFullYear();

  return (
    <footer 
      className="border-t bg-gray-50"
      style={{
        borderTopColor: `${primaryColor}20`,
      }}
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* About Section */}
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <div 
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ backgroundColor: primaryColor }}
              >
                <span className="text-lg font-bold text-white">S</span>
              </div>
              <span 
                className="text-xl font-bold"
                style={{ color: secondaryColor }}
              >
                Store
              </span>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Your trusted online store for quality products and exceptional service.
            </p>
            <div className="flex space-x-4">
              <a
                href="#"
                className="text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Twitter"
              >
                <Twitter className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Shop Links */}
          <div>
            <h3 
              className="font-semibold mb-4"
              style={{ color: secondaryColor }}
            >
              Shop
            </h3>
            <ul className="space-y-2">
              <li>
                <Link 
                  href="/products" 
                  className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  All Products
                </Link>
              </li>
              <li>
                <Link 
                  href="/collections" 
                  className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Collections
                </Link>
              </li>
              <li>
                <Link 
                  href="/categories" 
                  className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Categories
                </Link>
              </li>
              <li>
                <Link 
                  href="/search" 
                  className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Search
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h3 
              className="font-semibold mb-4"
              style={{ color: secondaryColor }}
            >
              Customer Service
            </h3>
            <ul className="space-y-2">
              <li>
                <Link 
                  href="/account" 
                  className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  My Account
                </Link>
              </li>
              <li>
                <Link 
                  href="/account/orders" 
                  className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Order History
                </Link>
              </li>
              <li>
                <Link 
                  href="/account/wishlist" 
                  className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Wishlist
                </Link>
              </li>
              <li>
                <Link 
                  href="/help" 
                  className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Help Center
                </Link>
              </li>
              <li>
                <Link 
                  href="/contact" 
                  className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 
              className="font-semibold mb-4"
              style={{ color: secondaryColor }}
            >
              Contact
            </h3>
            <ul className="space-y-3">
              <li className="flex items-start space-x-3">
                <MapPin className="h-5 w-5 text-gray-400 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-600">
                  123 Store Street, City, Country
                </span>
              </li>
              <li className="flex items-center space-x-3">
                <Phone className="h-5 w-5 text-gray-400 flex-shrink-0" />
                <a 
                  href="tel:+1234567890" 
                  className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  +1 (234) 567-890
                </a>
              </li>
              <li className="flex items-center space-x-3">
                <Mail className="h-5 w-5 text-gray-400 flex-shrink-0" />
                <a 
                  href="mailto:support@store.com" 
                  className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  support@store.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-sm text-gray-600">
              © {currentYear} Store. All rights reserved.
            </p>
            <div className="flex space-x-6">
              <Link 
                href="/privacy" 
                className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                Privacy Policy
              </Link>
              <Link 
                href="/terms" 
                className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                Terms of Service
              </Link>
              <Link 
                href="/shipping" 
                className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                Shipping Policy
              </Link>
              <Link 
                href="/returns" 
                className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                Returns
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
