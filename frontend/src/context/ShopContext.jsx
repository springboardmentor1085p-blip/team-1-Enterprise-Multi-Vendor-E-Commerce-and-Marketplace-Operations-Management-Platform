import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  initialOrders, initialProfile, initialAddresses,
  initialWishlist, initialRecentlyViewed
} from "../data/accountData";
import { orderApi, addressApi } from "../api/api";
import { useAuth } from "./AuthContext";

const ShopContext = createContext(null);

const load = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

// Map backend OrderResponseDto shape → shape the UI expects
function mapOrder(o) {
  const rawStatus = o.orderStatus || o.status || "Processing";
  const normalizedStatus = String(rawStatus).toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  return {
    id: o.orderId || o.id,
    date: o.placedAt || o.createdAt || o.orderDate || o.date,
    status: normalizedStatus,
    total: o.grandTotal || o.totalAmount || o.total || 0,
    paymentMethod: o.paymentMethod || "Not specified",
    expected: o.estimatedDelivery || o.expected || "",
    courier: o.courierName || o.courier || "",
    trackingId: o.trackingId || "",
    items: (o.items || o.orderItems || []).map((i) => ({
      id: i.productId || i.id,
      name: i.productNameSnapshot || i.productName || i.name,
      price: i.unitPrice || i.price || 0,
      quantity: i.quantity || 1,
      image: i.imageUrl || i.image || "",
      emoji: i.emoji || "",
    })),
  };
}

function mapAddress(a) {
  return {
    id: a.addressId || a.id,
    name: a.recipientName || a.name || "",
    phone: a.phone || "",
    line: a.addressLine || a.line || "",
    city: a.city || "",
    state: a.region || a.state || "",
    pincode: a.postalCode || a.pincode || "",
    type: a.type || "Home",
    isDefault: Boolean(a.isDefault),
  };
}

export function ShopProvider({ children }) {
  const { profile: authProfile } = useAuth();
  const [orders, setOrders]       = useState(() => load("ss_orders", initialOrders));
  const [profile, setProfile]     = useState(() => load("ss_profile", initialProfile));
  const [addresses, setAddresses] = useState(() => load("ss_addresses", initialAddresses));
  const [wishlist, setWishlist]   = useState(() => load("ss_wishlist", initialWishlist));
  const [recentlyViewed]          = useState(() => load("ss_recent", initialRecentlyViewed));
  const [notifications, setNotifications] = useState(() => load("ss_notifications", [
    { id: 1, title: "Welcome to SHOPSTACK", message: "Your account is ready.", date: "Today", read: false },
    { id: 2, title: "Order update", message: "Your order SS1002 has been shipped.", date: "Today", read: false }
  ]));

  // ── Fetch orders from backend when user is logged in ──────
  const fetchOrders = useCallback(async () => {
    try {
      const data = await orderApi.getMyOrders();
      setOrders(Array.isArray(data) ? data.map(mapOrder) : []);
    } catch {
      setOrders([]);
    }
  }, []);

  // ── Fetch addresses from backend when user is logged in ───
  const fetchAddresses = useCallback(async () => {
    try {
      const data = await addressApi.getMyAddresses();
      if (Array.isArray(data) && data.length > 0) {
        setAddresses(data.map(mapAddress));
      }
    } catch {
      // keep fallback
    }
  }, []);

  useEffect(() => {
    if (authProfile?.email) {
      fetchOrders();
      fetchAddresses();
    } else {
      setOrders([]);
    }
  }, [authProfile?.email, fetchOrders, fetchAddresses]);

  // Cancel order – calls the backend with explicit reason, throws if rejected
  const cancelOrder = useCallback(async (orderId, reason = "Cancelled by customer") => {
    if (authProfile?.email) {
      await orderApi.cancelOrder(orderId, reason);
    }
    setOrders((old) =>
      old.map((o) =>
        String(o.id) === String(orderId)
          ? { ...o, status: "Cancelled", expected: "Order cancelled" }
          : o
      )
    );
  }, [authProfile?.email]);

  // ── Persist to localStorage ────────────────────────────────
  useEffect(() => localStorage.setItem("ss_orders", JSON.stringify(orders)), [orders]);
  useEffect(() => localStorage.setItem("ss_profile", JSON.stringify(profile)), [profile]);
  useEffect(() => localStorage.setItem("ss_addresses", JSON.stringify(addresses)), [addresses]);
  useEffect(() => localStorage.setItem("ss_wishlist", JSON.stringify(wishlist)), [wishlist]);
  useEffect(() => localStorage.setItem("ss_notifications", JSON.stringify(notifications)), [notifications]);

  const value = {
    orders, setOrders, fetchOrders, cancelOrder,
    profile, setProfile,
    addresses, setAddresses, fetchAddresses,
    wishlist, setWishlist,
    recentlyViewed,
    notifications, setNotifications,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export const useShop = () => {
  const context = useContext(ShopContext);
  if (!context) throw new Error("useShop must be used inside ShopProvider");
  return context;
};
