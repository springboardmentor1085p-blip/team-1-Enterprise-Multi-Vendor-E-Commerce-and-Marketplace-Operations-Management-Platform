
import React, { createContext, useContext, useEffect, useState } from "react";
import { wishlistApi } from "../api/api";

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  const [wishlist, setWishlist] = useState(() => {
    return JSON.parse(
      localStorage.getItem("shopstack-wishlist") || "[]"
    );
  });

  // Save existing frontend wishlist
  useEffect(() => {
    localStorage.setItem(
      "shopstack-wishlist",
      JSON.stringify(wishlist)
    );
  }, [wishlist]);

  // Check backend wishlist connection when logged in
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const checkBackendWishlist = async () => {
      try {
        await wishlistApi.getWishlist();
        console.log("Backend wishlist connected successfully");
      } catch (error) {
        console.warn("Backend wishlist connection:", error.message);
      }
    };

    checkBackendWishlist();
  }, []);

  const addToWishlist = (product) => {
    setWishlist((prev) => {
      if (prev.some((item) => String(item.id) === String(product.id))) {
        return prev;
      }
      return [...prev, product];
    });
  };

  const removeFromWishlist = (id) => {
    setWishlist((prev) =>
      prev.filter((item) => String(item.id) !== String(id))
    );
  };

  const isWishlisted = (id) =>
    wishlist.some((item) => String(item.id) === String(id));

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        addToWishlist,
        removeFromWishlist,
        isWishlisted,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
