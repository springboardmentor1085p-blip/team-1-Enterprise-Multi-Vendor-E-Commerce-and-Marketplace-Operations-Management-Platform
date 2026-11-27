
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { cartApi } from "../api/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);
const STORAGE_KEY = "shopstack-cart";

export function CartProvider({ children }) {
  // local cart (used before user logs in / as fallback)
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [syncing, setSyncing] = useState(false);
const { user } = useAuth();

  // ── Sync cart from backend when user signs in ──────────────
  const fetchCartFromBackend = useCallback(async () => {
    try {
      setSyncing(true);
      const data = await cartApi.getCart();
      // data is CartResponseDto; map items to our local shape
      const mapped = (data?.items || []).map((item) => ({
        id: item.productId,
        cartItemId: item.cartItemId,       // needed for PUT/DELETE
        name: item.productName,
        price: item.price,
        image: item.imageUrl || "",
        category: item.category || "",
        quantity: item.quantity,
      }));
      if (mapped.length > 0) {
  setCart((currentCart) =>
    mapped.map((backendItem) => {
      const existingItem = currentCart.find(
        (localItem) => String(localItem.id) === String(backendItem.id)
      );

      return {
        ...backendItem,
        image: backendItem.image || existingItem?.image || "",
      };
    })
  );
}
    } catch {
      // backend unreachable – keep local cart
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchCartFromBackend();
    }
  }, [user, fetchCartFromBackend]);

  // ── Persist to localStorage whenever cart changes ──────────
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  // ── Cart actions ───────────────────────────────────────────
 async function addToCart(product, quantity = 1) {
  setCart((current) => {
    const existing = current.find((item) => item.id === product.id);

    if (existing) {
      return current.map((item) =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + quantity }
          : item
      );
    }

    return [...current, { ...product, quantity }];
  });

  // Keep demo products local until they are mapped
  // to real backend product IDs.
}

  async function removeFromCart(id) {
    const item = cart.find((i) => i.id === id);
    setCart((current) => current.filter((i) => i.id !== id));

    if (user && item?.cartItemId) {
      try {
        await cartApi.removeItem(item.cartItemId);
      } catch {
        // keep optimistic state
      }
    }
  }

  async function updateQuantity(id, quantity) {
    if (quantity < 1) return removeFromCart(id);

    const item = cart.find((i) => i.id === id);
    setCart((current) =>
      current.map((i) => (i.id === id ? { ...i, quantity } : i))
    );

    if (user && item?.cartItemId) {
      try {
        await cartApi.updateItem(item.cartItemId, quantity);
      } catch {
        // keep optimistic state
      }
    }
  }

  async function clearCart() {
    setCart([]);
    if (user) {
      try {
        await cartApi.clearCart();
      } catch {
        // ignore
      }
    }
  }

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        itemCount,
        subtotal,
        syncing,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
