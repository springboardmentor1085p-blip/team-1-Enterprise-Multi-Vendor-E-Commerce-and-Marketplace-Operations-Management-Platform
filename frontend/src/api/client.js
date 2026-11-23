const API_BASE = "/api";

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("token");

  const headers = {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || errorData.error || `HTTP error ${response.status}`);
  }

  return response.status === 204 ? null : response.json();
}

// 1. Authentication
export async function registerWithBackend(payload) {
  const data = await apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const jwt = data?.token || data?.jwtToken;
  if (jwt) {
    localStorage.setItem("token", jwt);
  }
  return data;
}

export async function loginWithBackend(email, password) {
  const data = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  // Backend returns "token" field (not "jwtToken")
  const jwt = data?.token || data?.jwtToken;
  if (jwt) {
    localStorage.setItem("token", jwt);
  }
  return data;
}

export async function socialLoginWithBackend(firebaseUser) {
  const email = firebaseUser.email?.toLowerCase();
  const fullName = firebaseUser.displayName || "Google User";

  const data = await apiRequest("/auth/social-login", {
    method: "POST",
    body: JSON.stringify({ email, fullName, provider: "google" }),
  });
  // Backend returns "token" field (not "jwtToken")
  const jwt = data?.token || data?.jwtToken;
  if (jwt) {
    localStorage.setItem("token", jwt);
  }
  return data;
}

// 2. Product Catalog
export async function getProducts(params = {}) {
  const query = new URLSearchParams(params).toString();
  const endpoint = `/products${query ? `?${query}` : ""}`;
  return apiRequest(endpoint);
}

export async function getProductById(id) {
  return apiRequest(`/products/${id}`);
}

export async function getCategories() {
  return apiRequest("/categories");
}

export async function getBrands() {
  return apiRequest("/brands");
}

// 3. Vendor Product Management
export async function createBackendProduct(payload) {
  return apiRequest("/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateBackendProduct(id, payload) {
  return apiRequest(`/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteBackendProduct(id) {
  return apiRequest(`/products/${id}`, {
    method: "DELETE",
  });
}

// 4. Admin Management
export async function updateProductStatus(id, status) {
  return apiRequest(`/products/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function getVendors() {
  return apiRequest("/vendors");
}

export async function updateVendorStatus(vendorId, status) {
  return apiRequest(`/vendors/${vendorId}/status`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

// 5. Vendor Analytics
export async function getVendorAnalytics(vendorId) {
  return apiRequest(`/vendors/${vendorId}/analytics`);
}

export async function getVendorTopProducts(vendorId, limit = 5) {
  return apiRequest(`/vendors/${vendorId}/analytics/top-products?limit=${limit}`);
}

export async function getVendorLowStock(vendorId, threshold = 5) {
  return apiRequest(`/vendors/${vendorId}/analytics/low-stock?threshold=${threshold}`);
}
