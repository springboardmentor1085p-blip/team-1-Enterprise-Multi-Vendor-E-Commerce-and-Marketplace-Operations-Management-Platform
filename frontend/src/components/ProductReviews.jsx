import React, { useCallback, useEffect, useState } from "react";
import { MessageSquare, Star } from "lucide-react";
import { apiFetch } from "../api/api";
import { useAuth } from "../context/AuthContext";
import "../styles.css";

export default function ProductReviews({ product }) {
  const { profile } = useAuth();
  const productId = product?.backendProductId || product?.id;
  const isBackendProduct = /^\d+$/.test(String(productId || ""));
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(isBackendProduct);
  const [saving, setSaving] = useState(false);

  const loadReviews = useCallback(async () => {
    if (!isBackendProduct) return;
    setLoading(true);
    try {
      setReviews(await apiFetch(`/api/products/${productId}/reviews`));
    } catch (err) {
      setError(err.message || "Reviews could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [isBackendProduct, productId]);

  useEffect(() => { loadReviews(); }, [loadReviews]);

  const submitReview = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await apiFetch(`/api/products/${productId}/reviews`, {
        method: "POST",
        body: JSON.stringify({ rating, comment: comment.trim() })
      });
      setComment("");
      await loadReviews();
    } catch (err) {
      setError(err.message || "Your review could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const averageRating = reviews.length
    ? reviews.reduce((total, item) => total + item.rating, 0) / reviews.length
    : Number(product?.rating || 0);

  return (
    <section className="reviews-section">
      <div className="reviews-heading">
        <div><span className="customer-eyebrow">CUSTOMER FEEDBACK</span><h2>Customer Reviews</h2></div>
        <div className="average-rating"><Star fill="#f5b942" color="#f5b942" /><strong>{averageRating.toFixed(1)}</strong><small>({reviews.length} reviews)</small></div>
      </div>

      {isBackendProduct ? (
        profile ? (
          <form className="review-form" onSubmit={submitReview}>
            <h3>Write a Review</h3>
            <label>Your Rating</label>
            <div className="rating-select">{[1, 2, 3, 4, 5].map((value) => <button type="button" key={value} onClick={() => setRating(value)} aria-label={`${value} stars`}><Star size={25} fill={value <= rating ? "#f5b942" : "none"} color={value <= rating ? "#f5b942" : "#b8c5bb"} /></button>)}</div>
            <label htmlFor="product-review">Your Review</label>
            <textarea id="product-review" value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Share your experience with this product..." rows={4} maxLength={2000} required />
            {error && <p role="alert" className="form-error">{error}</p>}
            <button className="review-submit" type="submit" disabled={saving}>{saving ? "Saving…" : "Submit Review"}</button>
          </form>
        ) : <p>Sign in as a customer to leave a review.</p>
      ) : <p>Reviews are available for products in the live marketplace catalog.</p>}

      <div className="reviews-list">
        {loading ? <p>Loading reviews…</p> : reviews.length ? reviews.map((item) => (
          <article className="review-card" key={item.reviewId}>
            <div className="review-avatar">{item.customerName?.charAt(0)?.toUpperCase() || "C"}</div>
            <div><strong>{item.customerName}</strong><div className="review-stars">{Array.from({ length: item.rating }, (_, index) => <Star key={index} size={14} fill="#f5b942" color="#f5b942" />)}</div><p>{item.comment}</p><small>{new Date(item.createdAt).toLocaleDateString("en-IN")}</small></div>
          </article>
        )) : <p className="no-reviews"><MessageSquare size={17} /> No reviews yet. Be the first to review!</p>}
      </div>
    </section>
  );
}
