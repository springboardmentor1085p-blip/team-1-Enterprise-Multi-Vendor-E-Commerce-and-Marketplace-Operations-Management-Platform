import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  initialOrders, initialProfile, initialAddresses,
  initialWishlist, initialRecentlyViewed
} from "../data/accountData";
import { orderApi } from "../api/api";
import { auth } from "../lib/firebase";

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
  return {
    id: o.orderId || o.id,
    date: o.createdAt || o.orderDate || o.date,
    status: o.orderStatus || o.status || "Processing",
    total: o.totalAmount || o.total || 0,
    paymentMethod: o.paymentMethod || "Not specified",
    expected: o.estimatedDelivery || o.expected || "",
    courier: o.courierName || o.courier || "",
    trackingId: o.trackingId || "",
    items: (o.orderItems || o.items || []).map((i) => ({
      id: i.productId || i.id,
      name: i.productName || i.name,
      price: i.price || 0,
      quantity: i.quantity || 1,
      image: i.imageUrl || i.image || "",
      emoji: i.emoji || "",
    })),
  };
}

export function ShopProvider({ children }) {
  const [orders, setOrders]       = useState(() => load("ss_orders", initialOrders));
  const [profile, setProfile]     = useState(() => load("ss_profile", initialProfile));
  const [addresses, setAddresses] = useState(() => load("ss_addresses", initialAddresses));
  const [wishlist, setWishlist]   = useState(() => load("ss_wishlist", initialWishlist));
  const [recentlyViewed]          = useState(() => load("ss_recent", initialRecentlyViewed));
  const [notifications, setNotifications] = useState(() => load("ss_notifications", [
    { id: 1, title: "Welcome to SHOPSTACK", message: "Your account is ready.", date: "Today", read: false },
    { id: 2, title: "Order update", message: "Your order SS1002 has been shipped.", date: "Today", read: false }
  ]));

const [user, setUser] = useState(null);

useEffect(() => {
  if (!auth) {
    setUser(null);
    return;
  }

  const unsub = auth.onAuthStateChanged((u) => setUser(u));
  return unsub;
}, []);

  // ── Fetch orders from backend when user is logged in ──────
  const fetchOrders = useCallback(async () => {
    try {
      const data = await orderApi.getMyOrders();
      if (Array.isArray(data) && data.length > 0) {
        setOrders(data.map(mapOrder));
      }
    } catch {
      // backend unreachable – keep local/dummy orders
    }
  }, []);

  useEffect(() => {
    if (user) fetchOrders();
  }, [user, fetchOrders]);

  // Cancel order – also calls the backend
  const cancelOrder = useCallback(async (orderId) => {
    if (user) {
      try {
        await orderApi.cancelOrder(orderId);
      } catch {
        // ignore – update UI anyway
      }
    }
    setOrders((old) =>
      old.map((o) =>
        String(o.id) === String(orderId)
          ? { ...o, status: "Cancelled", expected: "Order cancelled" }
          : o
      )
    );
  }, [user]);

  // ── Persist to localStorage ────────────────────────────────
  useEffect(() => localStorage.setItem("ss_orders", JSON.stringify(orders)), [orders]);
  useEffect(() => localStorage.setItem("ss_profile", JSON.stringify(profile)), [profile]);
  useEffect(() => localStorage.setItem("ss_addresses", JSON.stringify(addresses)), [addresses]);
  useEffect(() => localStorage.setItem("ss_wishlist", JSON.stringify(wishlist)), [wishlist]);
  useEffect(() => localStorage.setItem("ss_notifications", JSON.stringify(notifications)), [notifications]);

  const value = {
    orders, setOrders, fetchOrders, cancelOrder,
    profile, setProfile,
    addresses, setAddresses,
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
