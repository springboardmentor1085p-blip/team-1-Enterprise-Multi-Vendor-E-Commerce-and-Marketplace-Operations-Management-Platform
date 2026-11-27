import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ShoppingCart, Zap, Star } from "lucide-react";
import { products } from "../../data/products";
import { useCart } from "../../context/CartContext";
import ProductReviews from "../../components/ProductReviews";
import RecommendedProducts from "../../components/RecommendedProducts";
import { getProductById } from "../../api/client";
export default function ProductDetails() {
  const { id } = useParams();
  const staticProduct = products.find((p) => String(p.id) === String(id));
  const [backendProduct, setBackendProduct] = useState(null);
  const [loadingBackendProduct, setLoadingBackendProduct] = useState(false);
  useEffect(() => {
    if (staticProduct || !/^\d+$/.test(id)) return;
    setLoadingBackendProduct(true);
    getProductById(id).then((item) => {
      const activeVariants = (item.variants || []).filter((entry) => entry.active !== false);
      const variant = activeVariants.find((entry) => Number(entry?.availableStock ?? entry?.stockQuantity ?? 0) > 0)
        || activeVariants[0]
        || item.variants?.[0];
      const referenceProduct = products.find((product) => product.name.trim().toLocaleLowerCase() === item.name?.trim().toLocaleLowerCase());
      setBackendProduct({
        id: String(item.productId || item.id),
        variantId: variant?.variantId,
        name: item.name,
        category: item.categoryName || "General",
        price: Number(variant?.price || 0),
        stock: Number(variant?.availableStock ?? variant?.stockQuantity ?? 0),
        image: item.imageUrls?.[0] || "https://placehold.co/600x500?text=Product",
        description: item.description || "",
        rating: item.averageRating > 0 ? item.averageRating : referenceProduct?.rating || 0,
        oldPrice: Number(referenceProduct?.oldPrice || variant?.price || 0)
      });
    }).catch(() => setBackendProduct(null)).finally(() => setLoadingBackendProduct(false));
  }, [id, staticProduct]);
  const product = staticProduct || backendProduct;
  const { addToCart } = useCart();
  const navigate = useNavigate();

  if (!product && loadingBackendProduct) return <main className="page-wrap"><p>Loading product details…</p></main>;
  if (!product) return <main className="page-wrap"><h2>Product not found</h2><Link to="/customer/dashboard">Back to products</Link></main>;
  return <main className="page-wrap">
    <Link className="back-link" to="/customer/dashboard"><ArrowLeft size={17}/> Back to products</Link>
    <div className="detail-layout">
      <div className="detail-image"><img src={product.image} alt={product.name}/></div>
      <div className="detail-content"><span className="eyebrow">{product.category}</span><h1>{product.name}</h1>
        <div className="rating detail-rating"><Star size={16} fill="currentColor"/> {product.rating} · Customer rating</div>
        <div className="detail-price">₹{product.price.toLocaleString("en-IN")} <del>₹{product.oldPrice.toLocaleString("en-IN")}</del></div>
        <p>{product.description}</p>
        <p className="stock">{product.stock !== undefined && Number(product.stock) <= 0 ? "✕ Out of stock" : "✓ In stock · Ready to ship"}</p>
        <div className="detail-buttons"><button className="btn-secondary" disabled={product.stock !== undefined && Number(product.stock) <= 0} onClick={async () => { await addToCart(product); }}><ShoppingCart/> Add to cart</button><button className="btn-buy" disabled={product.stock !== undefined && Number(product.stock) <= 0} onClick={async () => { if (await addToCart(product)) navigate("/checkout"); }}><Zap/> Buy now</button></div>
        <div className="delivery-note">♻️ Thoughtfully selected product · Secure checkout</div>
      </div>
    </div>
    <RecommendedProducts currentProduct={product} />
      <ProductReviews product={product} />
  </main>;
}
