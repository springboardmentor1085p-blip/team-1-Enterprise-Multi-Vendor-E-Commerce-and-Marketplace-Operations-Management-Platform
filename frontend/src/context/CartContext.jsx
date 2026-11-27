
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { cartApi } from "../api/api";
import { auth } from "../lib/firebase";
import { useAuth } from "./AuthContext";
import { getProducts } from "../api/client";

const CartContext = createContext(null);
const STORAGE_KEY = "shopstack-cart";

export function CartProvider({ children }) {
  const { user: profileUser } = useAuth();
  // local cart (used before user logs in / as fallback)
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [syncing, setSyncing] = useState(false);
  const [cartError, setCartError] = useState("");
  const [firebaseUser, setFirebaseUser] = useState(auth.currentUser);
  const hasBackendToken = Boolean(localStorage.getItem("token"));
  const user = hasBackendToken ? (profileUser || firebaseUser) : null;

  // Track auth state so we know when to sync with backend
  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => setFirebaseUser(u));
    return unsub;
  }, []);

  // ── Sync cart from backend when user signs in ──────────────
  const fetchCartFromBackend = useCallback(async () => {
    try {
      setSyncing(true);
      // Merge any guest cart items (items without a server cartItemId) into the server cart
      let guestItems = [];
      try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        if (Array.isArray(stored)) {
          guestItems = stored.filter((item) => !item.cartItemId);
        }
      } catch {
        guestItems = [];
      }

      for (const guestItem of guestItems) {
        const productId = guestItem.backendProductId || Number(guestItem.id);
        if (Number.isSafeInteger(Number(productId)) && Number(productId) > 0) {
          try {
            await cartApi.addItem(Number(productId), guestItem.quantity || 1);
          } catch {
            // Skip guest item if unavailable or out of stock
          }
        }
      }

      const data = await cartApi.getCart();
      // data is CartResponseDto; map items to our local shape
      const mapped = (data?.items || []).map((item) => ({
        id: item.productId,
        variantId: item.variantId,
        cartItemId: item.cartItemId,       // needed for PUT/DELETE
        name: item.productName,
        price: item.unitPrice,
        image: item.imageUrl || "",
        category: item.category || "",
        quantity: item.quantity,
      }));
      // Preserve any locally-known images for items where backend returned no imageUrl
      setCart((currentCart) =>
        mapped.map((backendItem) => {
          const existing = currentCart.find(
            (localItem) => String(localItem.id) === String(backendItem.id)
          );
          return {
            ...backendItem,
            image: backendItem.image || existing?.image || "",
          };
        })
      );
    } catch {
      setCartError("Your saved cart could not be loaded. Check your connection before checkout.");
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
    setCartError("");
    let cartProduct = product;
    if (user && !cartProduct.variantId) {
      try {
        // Static reference and recommendation cards do not have a sellable variant ID.
        const result = await getProducts({ keyword: product.name, page: 0, size: 20 });
        const items = result?.content || (Array.isArray(result) ? result : []);
        const match = items.find((item) => item.name?.trim().toLocaleLowerCase() === product.name?.trim().toLocaleLowerCase());
        const activeVariants = (match?.variants || []).filter((item) => item.active !== false);
        const variant = activeVariants.find((item) => Number(item?.availableStock ?? item?.stockQuantity ?? 0) > 0)
          || activeVariants[0]
          || match?.variants?.[0];
        if (!match || !variant?.variantId) {
          setCartError("This product is not available for checkout yet.");
          return false;
        }
        cartProduct = { ...product, id: String(match.productId || match.id), variantId: variant.variantId, price: Number(variant.price ?? product.price ?? 0), stock: Number(variant.availableStock ?? 0), image: match.imageUrls?.[0] || product.image };
      } catch (err) {
        setCartError(err.message || "Could not find this product in the catalog.");
        return false;
      }
    }

    setCart((current) => {
      const existing = current.find((item) => item.id === cartProduct.id);
      if (existing) {
        return current.map((item) => item.id === cartProduct.id ? { ...item, quantity: item.quantity + quantity } : item);
      }
      return [...current, { ...cartProduct, quantity }];
    });

    if (user) {
      try {
        const productId = cartProduct.backendProductId || Number(cartProduct.id);
        if (!Number.isSafeInteger(Number(productId)) || Number(productId) <= 0) {
          throw new Error("Could not resolve this product in the marketplace catalog.");
        }
        const data = await cartApi.addItem(Number(productId), quantity);
        const mapped = (data?.items || []).map((item) => ({
          id: item.productId,
          variantId: item.variantId,
          cartItemId: item.cartItemId,
          name: item.productName,
          price: item.unitPrice,
          image: item.imageUrl || "",
          category: item.category || "",
          quantity: item.quantity,
        }));
        setCart(mapped);
        return true;
      } catch (err) {
        setCart((current) => {
          const existing = current.find((item) => item.id === cartProduct.id);
          if (!existing) return current;
          if (existing.quantity <= quantity) return current.filter((item) => item.id !== cartProduct.id);
          return current.map((item) => item.id === cartProduct.id ? { ...item, quantity: item.quantity - quantity } : item);
        });
        setCartError(err.message || "Could not add this item to your cart. Please try again.");
        return false;
      }
    }
    return true;
  }
  async function removeFromCart(id) {
    const item = cart.find((i) => i.id === id);
    const previousCart = [...cart];
    setCart((current) => current.filter((i) => i.id !== id));

    if (user && item?.cartItemId) {
      try {
        await cartApi.removeItem(item.cartItemId);
      } catch (err) {
        setCart(previousCart);
        setCartError("Failed to remove item from cart: " + (err.message || "Server error"));
      }
    }
  }

  async function updateQuantity(id, quantity) {
    if (quantity < 1) return removeFromCart(id);

    const item = cart.find((i) => i.id === id);
    const previousCart = [...cart];
    setCart((current) =>
      current.map((i) => (i.id === id ? { ...i, quantity } : i))
    );

    if (user && item?.cartItemId) {
      try {
        await cartApi.updateItem(item.cartItemId, quantity);
      } catch (err) {
        setCart(previousCart);
        setCartError("Failed to update cart quantity: " + (err.message || "Server error"));
      }
    }
  }

  async function clearCart() {
    const previousCart = [...cart];
    setCart([]);
    if (user) {
      try {
        await cartApi.clearCart();
      } catch (err) {
        setCart(previousCart);
        setCartError("Failed to clear cart: " + (err.message || "Server error"));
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
        cartError,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}


