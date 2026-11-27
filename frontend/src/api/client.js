const API_BASE = "/api";

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("token");

  const headers = {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeout || 12000);

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || `HTTP error ${response.status}`);
    }

    return response.status === 204 ? null : response.json();
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Request timed out. Please check your connection and server status.");
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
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
  const idToken = await firebaseUser.getIdToken(true);

  const data = await apiRequest("/auth/social-login", {
    method: "POST",
    body: JSON.stringify({ idToken }),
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

// 3. Vendor Product & Order Management
export async function getVendorProducts() {
  return apiRequest("/vendor/products");
}

export async function getVendorOrders() {
  return apiRequest("/vendor/orders");
}

export async function createBackendProduct(payload) {
  return apiRequest("/vendor/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateBackendProduct(id, payload) {
  return apiRequest(`/vendor/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteBackendProduct(id) {
  return apiRequest(`/vendor/products/${id}`, {
    method: "DELETE",
  });
}

// 4. Admin Management
export async function updateProductStatus(id, status) {
  return apiRequest(`/admin/products/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: status.toUpperCase(), notes: "Reviewed in admin catalog" }),
  });
}

export async function getAdminProducts() {
  return apiRequest("/admin/products");
}

export async function getVendors() {
  return apiRequest("/admin/vendors");
}

export async function getUsers() {
  return apiRequest("/users");
}

export async function updateVendorStatus(vendorId, status) {
  return apiRequest(`/admin/vendors/${vendorId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

// 5. Vendor Analytics
export async function getVendorAnalytics(vendorId) {
  return apiRequest("/vendor/analytics/overview");
}

export async function getVendorTopProducts(vendorId, limit = 5) {
  return apiRequest(`/vendor/analytics/top-products?limit=${limit}`);
}

export async function getVendorLowStock(vendorId, threshold = 5) {
  return apiRequest(`/vendor/analytics/low-stock?threshold=${threshold}`);
}
