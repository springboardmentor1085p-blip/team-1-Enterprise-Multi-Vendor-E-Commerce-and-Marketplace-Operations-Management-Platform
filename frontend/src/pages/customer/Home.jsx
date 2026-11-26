
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Leaf,
  Truck,
  ShieldCheck,
  Recycle,
  Heart
} from "lucide-react";

import WishlistButton from "../../components/WishlistButton";
import ProductFilters from "../../components/ProductFilters";
import ProductCard from "../../components/ProductCard";
import { getProducts } from "../../api/client";
import { products as referenceProducts } from "../../data/products";

const referenceProductByName = new Map(referenceProducts.map((product) => [product.name.trim().toLocaleLowerCase(), product]));

const CATALOG_PAGE_SIZE = 24;


export default function Home() {
  const [vendorProducts, setVendorProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [catalogPage, setCatalogPage] = useState(0);
  const [hasMoreProducts, setHasMoreProducts] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const productRequestId = useRef(0);

  const loadProducts = useCallback(async (page = 0, append = false, keyword = "") => {
      const requestId = ++productRequestId.current;
      setLoadingProducts(true);
      try {
        const backendResult = await getProducts({
          page,
          size: CATALOG_PAGE_SIZE,
          sort: "createdAt,desc",
          ...(keyword.trim() ? { keyword: keyword.trim() } : {})
        });
        if (requestId !== productRequestId.current) return;
        const items = backendResult?.content || (Array.isArray(backendResult) ? backendResult : []);
        const mapped = items.map(p => {
          const activeVariants = (p.variants || []).filter((item) => item.active !== false);
          const variant = activeVariants.find((item) => Number(item?.availableStock ?? item?.stockQuantity ?? 0) > 0)
            || activeVariants[0]
            || p.variants?.[0];
          const referenceProduct = referenceProductByName.get(p.name?.trim().toLocaleLowerCase());
          return {
            id: String(p.id || p.productId),
            backendProductId: p.productId || p.id,
            variantId: variant?.variantId,
            name: p.name,
            category: p.categoryName || "Electronics",
            price: variant?.price || p.basePrice || p.price || 99,
            oldPrice: referenceProduct?.oldPrice,
            stock: variant?.availableStock ?? variant?.stockQuantity ?? 0,
            image: p.imageUrls?.[0] || p.image || "https://images.unsplash.com/photo-1505740420928-5e560c06d30e",
            description: p.description,
            approved: true,
            rating: p.averageRating > 0 ? p.averageRating : referenceProduct?.rating || 4.5,
            tag: referenceProduct?.tag,
            reviewsCount: p.reviewCount || 0,
            createdAt: p.createdAt
          };
        });
        setVendorProducts((previous) => {
          if (!append) return mapped;
          const existingIds = new Set(previous.map((product) => product.id));
          return [...previous, ...mapped.filter((product) => !existingIds.has(product.id))];
        });
        setCatalogPage(page);
        setHasMoreProducts(
          Boolean(
            backendResult?.hasNext ??
            (backendResult?.totalPages != null && page + 1 < backendResult.totalPages)
          )
        );
        setCatalogError("");
      } catch (backendErr) {
        if (requestId !== productRequestId.current) return;
        console.warn("Unable to load marketplace products:", backendErr);
        setCatalogError("Products could not be loaded. Please try again.");
        if (append) return;

        try {
          const saved = JSON.parse(localStorage.getItem("products") || "[]");

          setVendorProducts(
            Array.isArray(saved)
              ? saved.filter(product => product.approved === true)
              : []
          );
          setHasMoreProducts(false);
        } catch (error) {
          console.error("Unable to load saved products:", error);
          setVendorProducts([]);
        }
      } finally {
        if (requestId === productRequestId.current) setLoadingProducts(false);
      }
  }, []);

  useEffect(() => {
    let timer;
    const reloadProducts = () => {
      clearTimeout(timer);
      timer = setTimeout(() => loadProducts(0, false, search), search.trim() ? 250 : 0);
    };
    reloadProducts();

    window.addEventListener(
      "shopstack-products-updated",
      reloadProducts
    );

    window.addEventListener("storage", reloadProducts);

    return () => {
      productRequestId.current += 1;
      clearTimeout(timer);
      window.removeEventListener(
        "shopstack-products-updated",
        reloadProducts
      );

      window.removeEventListener("storage", reloadProducts);
    };
  }, [loadProducts, search]);

  const loadMoreProducts = () => {
    if (!loadingProducts && hasMoreProducts) {
      loadProducts(catalogPage + 1, true, search);
    }
  };

  const allProducts = useMemo(() => {
    return vendorProducts;
  }, [vendorProducts]);

  const categories = [
    "All",
    ...new Set(allProducts.map(p => p.category).filter(Boolean))
  ];
  const [category, setCategory] = useState("All");

  // Advanced filter states
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState("0");
  const [sortBy, setSortBy] = useState("default");

  // Filter and sort products
  const filtered = useMemo(() => {
let result = allProducts.filter((p) =>
        (category === "All" || p.category === category) &&
      p.name.toLowerCase().includes(search.toLowerCase()) &&
      (minPrice === "" || p.price >= Number(minPrice)) &&
      (maxPrice === "" || p.price <= Number(maxPrice)) &&
      (Number(p.rating ?? 0)) >= Number(minRating)
    );

    if (sortBy === "low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === "high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === "rating") {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === "newest") {
      result.sort(
        (a, b) =>
          new Date(b.createdAt || 0) -
          new Date(a.createdAt || 0)
      );
    }

    return result;
  }, [
    allProducts,
    search,
    category,
    minPrice,
    maxPrice,
    minRating,
    sortBy
  ]);

  return (
    <main>

      {/* HERO SECTION */}
      <section className="hero">

        <div className="hero-content">

          <span className="eyebrow">
            <Leaf size={15} />
            CONSCIOUS LIVING, BETTER SHOPPING
          </span>

          <h1>
            Shop better.
            <br />
            <em>Live greener.</em>
          </h1>

          <p>
            Discover thoughtful products from responsible
            brands and make every purchase count.
          </p>

          <a className="hero-btn" href="#products">
            Explore products <span>↗</span>
          </a>

          <div className="hero-stats">
            <div>
              <b>100%</b>
              <small>Thoughtful choices</small>
            </div>

            <div>
              <b>Eco-first</b>
              <small>Better everyday</small>
            </div>
          </div>

        </div>

        <div className="hero-image">
          <img
            src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=85"
            alt="Green sustainable lifestyle"
          />
        </div>

        <div className="hero-floating">
          <Leaf size={18} />
          <span>
            Small choices.
            <br />
            <b>Big impact.</b>
          </span>
        </div>

      </section>

      {/* BENEFITS SECTION */}
      <section className="benefits" id="benefits">

        <div>
          <Truck />
          <span>
            <b>Free shipping</b>
            <small>On orders above ₹999</small>
          </span>
        </div>

        <div>
          <Recycle />
          <span>
            <b>Eco-conscious</b>
            <small>Better products, less waste</small>
          </span>
        </div>

        <div>
          <ShieldCheck />
          <span>
            <b>Secure shopping</b>
            <small>Your data stays protected</small>
          </span>
        </div>

      </section>

      {/* PRODUCTS SECTION */}
      <section className="products-section">

        <div className="section-heading">

          <div>
            <span className="eyebrow">OUR COLLECTION</span>

            <h2>Find your everyday essentials</h2>

            <p>
              Good for you. A little kinder to the planet.
            </p>
          </div>

          <div className="search-box">

            <Search size={18} />

            <input
              id="product-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products…"
            />

          </div>

        </div>

        {/* CATEGORY FILTER */}
        <div className="category-row" id="categories">

          {categories.map((c) => (
            <button
              key={c}
              className={
                category === c
                  ? "category active"
                  : "category"
              }
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}

        </div>

        {/* ADVANCED PRODUCT FILTERS */}
        <ProductFilters
          minPrice={minPrice}
          setMinPrice={setMinPrice}
          maxPrice={maxPrice}
          setMaxPrice={setMaxPrice}
          minRating={minRating}
          setMinRating={setMinRating}
          sortBy={sortBy}
          setSortBy={setSortBy}
          resetFilters={() => {
            setMinPrice("");
            setMaxPrice("");
            setMinRating("0");
            setSortBy("default");
          }}
        />

        {/* PRODUCT GRID */}
        <div id="products">

          {filtered.length ? (

            <div className="product-grid">

              {filtered.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                />
              ))}

            </div>

          ) : loadingProducts ? (
            <div className="empty-state">Loading products…</div>
          ) : (

            <div className="empty-state">
              {catalogError || "No products match your search."}
            </div>

          )}

        </div>
        {hasMoreProducts && (
          <div className="catalog-load-more">
            <button type="button" className="hero-btn" onClick={loadMoreProducts} disabled={loadingProducts}>
              {loadingProducts ? "Loading…" : "Load more products"}
            </button>
          </div>
        )}
        {catalogError && vendorProducts.length > 0 && (
          <p className="catalog-error" role="status">{catalogError}</p>
        )}

      </section>

      {/* FOOTER */}
      <footer className="main-footer">

        <div className="footer-container">

          {/* BRAND */}
          <div className="footer-brand">

            <div className="footer-logo">

              <span className="footer-logo-icon">
                <Leaf size={21} />
              </span>

              SHOPSTACK

            </div>

            <p>
              Shop thoughtfully. Live sustainably.
              Discover products that make everyday living
              better for you and kinder to our planet.
            </p>

            <div className="footer-socials">

              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
              >
                Instagram
              </a>

              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
              >
                Facebook
              </a>

              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
              >
                LinkedIn
              </a>

            </div>

          </div>

          {/* QUICK LINKS */}
          <div className="footer-column">

            <h3>Quick Links</h3>

            <a href="/customer/dashboard">Home</a>

            <a href="/customer/dashboard#products">
              Shop Products
            </a>

            <a href="/customer/dashboard#categories">
              Categories
            </a>

            <a href="/wishlist">My Wishlist</a>

          </div>

          {/* CUSTOMER SERVICE */}
          <div className="footer-column">

            <h3>Customer Service</h3>

            <a href="/customer/dashboard#benefits">
              Why SHOPSTACK
            </a>

            <a
              href="#support"
              onClick={(e) => {
                e.preventDefault();
                document.querySelector(".support-toggle")?.click();
              }}
            >
              Contact Support
            </a>

            <a
              href="#support"
              onClick={(e) => {
                e.preventDefault();
                document.querySelector(".support-toggle")?.click();
              }}
            >
              FAQs & Help
            </a>

            <a href="/checkout">
              Payment Information
            </a>

          </div>

          {/* MY ACCOUNT */}
          <div className="footer-column">

            <h3>My Account</h3>

            <a href="/profile">My Profile</a>

            <a href="/cart">Shopping Cart</a>

            <a href="/addresses">My Addresses</a>

            <a href="/account-settings">
              Account Settings
            </a>

          </div>

          {/* NEWSLETTER */}
          <div className="footer-newsletter">

            <h3>Stay in the loop 🌿</h3>

            <p>
              Subscribe to receive updates about new products
              and sustainable shopping.
            </p>

            <form
              className="newsletter-form"
              onSubmit={(e) => {
                e.preventDefault();

                alert(
                  "Thank you for subscribing to SHOPSTACK!"
                );

                e.target.reset();
              }}
            >

              <input
                type="email"
                placeholder="Enter your email address"
                required
              />

              <button type="submit">
                Subscribe
              </button>

            </form>

            <small>
              Stay updated with SHOPSTACK.
            </small>

          </div>

        </div>

        {/* FOOTER BOTTOM */}
        <div className="footer-bottom">

          <p>
            © 2026 SHOPSTACK. All rights reserved.
          </p>

          <div>
            <span>Made with</span>

            <Heart
              size={14}
              fill="#16a36a"
              color="#16a36a"
            />

            <span>for a greener future.</span>
          </div>

        </div>

      </footer>

    </main>
  );
}
