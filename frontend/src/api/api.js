// ─────────────────────────────────────────────────────────────
// Central API helper – all backend calls go through here.
// Set VITE_API_BASE only when bypassing the Vite /api proxy.
// ─────────────────────────────────────────────────────────────

import { auth } from "../lib/firebase";

const API_BASE = import.meta.env.VITE_API_BASE || "";

/**
 * Generic fetch wrapper.
 * Attaches Spring Boot JWT (exchanging Firebase ID token if needed).
 */
async function exchangeFirebaseForBackendJwt() {
  try {
    const user = auth?.currentUser;
    if (!user) return null;
    const idToken = await user.getIdToken();
    const res = await fetch(`${API_BASE}/api/auth/social-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const jwt = data?.token || data?.jwtToken;
    if (jwt) {
      localStorage.setItem("token", jwt);
      return jwt;
    }
  } catch {
    // Backend unavailable or social-login failed
  }
  return null;
}

async function getAuthHeader() {
  let jwt = localStorage.getItem("token");
  if (!jwt) {
    jwt = await exchangeFirebaseForBackendJwt();
  }
  return jwt ? { Authorization: `Bearer ${jwt}` } : {};
}

export async function apiFetch(endpoint, options = {}) {
  const authHeader = await getAuthHeader();
  let response = await fetch(`${API_BASE}${endpoint}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...authHeader,
      ...(options.headers || {}),
    },
    ...options,
  });

  if ((response.status === 401 || response.status === 403) && !endpoint.startsWith("/api/auth/")) {
    const refreshedJwt = await exchangeFirebaseForBackendJwt();
    if (refreshedJwt) {
      response = await fetch(`${API_BASE}${endpoint}`, {
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${refreshedJwt}`,
          ...(options.headers || {}),
        },
        ...options,
      });
    }
  }

  if (!response.ok) {
    const err = await response.text().catch(() => response.statusText);
    throw new Error(`API error ${response.status}: ${err}`);
  }

  // 204 No Content – no JSON body
  if (response.status === 204) return null;
  return response.json();
}

// ─── Cart API ────────────────────────────────────────
export const cartApi = {
  getCart: () => apiFetch("/api/cart"),
  // Keep the public contract used by the repository's Main branch.
  addItem: (productId, quantity = 1) =>
    apiFetch("/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId, quantity }),
    }),
  updateItem: (itemId, quantity) =>
    apiFetch(`/api/cart/items/${itemId}`, {
      method: "PUT",
      body: JSON.stringify({ quantity }),
    }),
  removeItem: (itemId) => apiFetch(`/api/cart/items/${itemId}`, { method: "DELETE" }),
  clearCart: () => apiFetch("/api/cart", { method: "DELETE" }),
};

// ─── Order API ───────────────────────────────────────
export const orderApi = {
  getMyOrders: () => apiFetch("/api/orders"),
  getAdminOrders: () => apiFetch("/api/orders/admin"),
  getOrder: (id) => apiFetch(`/api/orders/${id}`),
  placeOrder: (payload) =>
    apiFetch("/api/orders/checkout", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateOrderStatus: (id, status, comments) =>
    apiFetch(`/api/orders/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status, comments }),
    }),
  cancelOrder: (id, reason) =>
    apiFetch(`/api/orders/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
};

// ─── Address API ────────────────────────────────────
export const addressApi = {
  getMyAddresses: () => apiFetch("/api/addresses"),
  createAddress: (payload) =>
    apiFetch("/api/addresses", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteAddress: (id) =>
    apiFetch(`/api/addresses/${id}`, {
      method: "DELETE",
    }),
};

// ─── Payment API ────────────────────────────────────
export const paymentApi = {
  processPayment: (payload) =>
    apiFetch("/api/payments/process", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getOrderPayments: (orderId) => apiFetch(`/api/payments/order/${orderId}`),
  verifyPayment: (reference) => apiFetch(`/api/payments/verify/${reference}`),
};

export const refundApi = {
  getForOrder: (orderId) => apiFetch(`/api/refunds/order/${orderId}`),
  request: (payload) => apiFetch("/api/refunds", {
    method: "POST",
    body: JSON.stringify(payload),
  }),
};

// ─── Coupon API ─────────────────────────────────────
export const couponApi = {
  getActiveCoupons: () => apiFetch("/api/coupons/active"),
  validateCoupon: (code, orderAmount) =>
    apiFetch("/api/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code, orderAmount }),
    }),
  getAllCoupons: () => apiFetch("/api/coupons"),
  createCoupon: (payload) =>
    apiFetch("/api/coupons", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  toggleCoupon: (couponId) =>
    apiFetch(`/api/coupons/${couponId}/toggle`, { method: "PATCH" }),
};

// ─── Profile API ────────────────────────────────────
export const profileApi = {
  getProfile: () => apiFetch("/api/users/profile"),
  updateProfile: (payload) =>
    apiFetch("/api/users/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};
