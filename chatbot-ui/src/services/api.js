
const BASE_URL = "http://localhost:8080/api";

export async function searchProducts(keyword) {
  const response = await fetch(
    `${BASE_URL}/products/search?q=${encodeURIComponent(keyword)}`
  );

  if (!response.ok) {
    throw new Error("Unable to search products.");
  }

  return response.json();
}

export async function getProductDetails(id) {
  const response = await fetch(`${BASE_URL}/products/${id}`);

  if (!response.ok) {
    throw new Error("Unable to fetch product details.");
  }

  return response.json();
}

export async function trackOrder(orderNumber) {
  const response = await fetch(
    `${BASE_URL}/orders/track/${encodeURIComponent(orderNumber)}`
  );

  if (!response.ok) {
    throw new Error("Unable to track this order.");
  }

  return response.json();
}

export async function loginCustomer(email, password) {
  const response = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });

  if (!response.ok) {
    throw new Error("Invalid email or password.");
  }

  return response.json();
}

export async function getMyOrders(token) {
  const response = await fetch(`${BASE_URL}/orders`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (response.status === 401) {
    throw new Error("Please log in again. Your session may have expired.");
  }

  if (!response.ok) {
    throw new Error("Unable to retrieve your orders.");
  }

  return response.json();
}

// Cancel customer's own order
export async function cancelMyOrder(orderId, token) {
  const response = await fetch(
    `${BASE_URL}/orders/${orderId}/cancel`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    throw new Error("Please log in again. Your session may have expired.");
  }

  if (response.status === 403) {
    throw new Error("You are not authorized to cancel this order.");
  }

  if (!response.ok) {
    throw new Error(
      data.message ||
      data.error ||
      "Unable to cancel this order. Please try again."
    );
  }

  return data;
}
