// ─────────────────────────────────────────────────────────────
// Central API helper – all backend calls go through here.
// Base URL is read from .env.local → VITE_API_BASE (must start with VITE_ for Vite)
// Example: VITE_API_BASE=http://localhost:8080
// ─────────────────────────────────────────────────────────────

const API_BASE = "";

/**
 * Generic fetch wrapper.
 * Attaches Firebase ID token if user is signed in.
 */
async function getAuthHeader() {
  const jwt = localStorage.getItem("token");
  if (jwt) {
    return { Authorization: `Bearer ${jwt}` };
  }
  try {
    const { auth } = await import("../lib/firebase");
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken();
      return { Authorization: `Bearer ${token}` };
    }
  } catch {
    // Firebase not ready – continue without auth header
  }
  return {};
}

export async function apiFetch(endpoint, options = {}) {
  const authHeader = await getAuthHeader();
  const response = await fetch(`${API_BASE}${endpoint}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...authHeader,
      ...(options.headers || {}),
    },
    ...options,
  });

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
  addItem: (variantId, quantity = 1) =>
    apiFetch("/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId: variantId, quantity }),
    }),
  updateItem: (itemId, quantity) =>
    apiFetch(`/api/cart/items/${itemId}`, {
      method: "PUT",
      body: JSON.stringify({ quantity }),
    }),
  removeItem: (itemId) => apiFetch(`/api/cart/items/${itemId}`, { method: "DELETE" }),
  clearCart: () => apiFetch("/api/cart", { method: "DELETE" }),
};

export const wishlistApi = {
  getWishlist: () => apiFetch("/api/wishlist"),

  addItem: (productId) =>
    apiFetch("/api/wishlist/items", {
      method: "POST",
      body: JSON.stringify({ productId }),
    }),

  removeItem: (itemId) =>
    apiFetch(`/api/wishlist/items/${itemId}`, {
      method: "DELETE",
    }),
};


// ─── Order API ───────────────────────────────────────
export const orderApi = {
  getMyOrders: () => apiFetch("/api/checkout/orders"),
  getOrder: (id) => apiFetch(`/api/checkout/orders/${id}`),
  placeOrder: (payload) =>
    apiFetch("/api/checkout", {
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
export const profileApi = {
  getProfile: () => apiFetch("/api/users/profile"),

  updateProfile: (payload) =>
    apiFetch("/api/users/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};