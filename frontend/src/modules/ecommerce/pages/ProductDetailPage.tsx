import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, MessageSquare, ShieldCheck, Star } from "lucide-react";
import { useAuth } from "../../../core/auth/AuthContext";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { ecommerceApi } from "../api";
import type { ProductDetail } from "../types";

interface ProductDetailPageProps {
  onCartChanged: () => void;
}

export function ProductDetailPage({ onCartChanged }: ProductDetailPageProps) {
  const { id } = useParams();
  const productId = Number(id);
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  // Review form
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Question form
  const [questionText, setQuestionText] = useState("");
  const [submittingQuestion, setSubmittingQuestion] = useState(false);

  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadProduct = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    try {
      const data = await ecommerceApi.getProduct(productId);
      setProduct(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Product not found", "error");
    } finally {
      setLoading(false);
    }
  }, [productId, showToast]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  const handleAddToCart = async () => {
    if (!product) return;
    if (!user) {
      navigate("/auth", { state: { from: `/ecommerce/products/${product.id}` } });
      return;
    }
    setAdding(true);
    try {
      await ecommerceApi.addToCart(product.id, qty);
      onCartChanged();
      showToast(`Added ${qty} × ${product.name} to bag`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not add to bag", "error");
    } finally {
      setAdding(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!user) {
      navigate("/auth", { state: { from: `/ecommerce/products/${product.id}` } });
      return;
    }
    setSubmittingReview(true);
    try {
      await ecommerceApi.createReview(product.id, {
        rating,
        title: reviewTitle,
        comment: reviewComment,
      });
      setReviewTitle("");
      setReviewComment("");
      showToast("Review published");
      await loadProduct();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to submit review", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!user) {
      navigate("/auth", { state: { from: `/ecommerce/products/${product.id}` } });
      return;
    }
    setSubmittingQuestion(true);
    try {
      await ecommerceApi.createQuestion(product.id, questionText);
      setQuestionText("");
      showToast("Question posted");
      await loadProduct();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to submit question", "error");
    } finally {
      setSubmittingQuestion(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading product details..." />;
  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-neutral-600">Product not found.</p>
        <Link to="/ecommerce" className="mt-4 inline-block text-sm font-medium underline">
          Back to Storefront
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF9F6] min-h-[calc(100vh-112px)] py-8">
      <div className="mx-auto max-w-6xl px-4">
        <Link
          to="/ecommerce"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Storefront
        </Link>

        {/* Main 2-column Product Showcase */}
        <div className="mt-5 grid gap-10 rounded-2xl border border-neutral-200 bg-white p-6 md:grid-cols-12 md:p-10">
          <div className="md:col-span-6">
            <div className="aspect-square overflow-hidden rounded-xl bg-neutral-100">
              <img
                src={product.image_url || "https://via.placeholder.com/800?text=Product"}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between md:col-span-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
                {product.brand} · SKU {product.sku}
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
                {product.name}
              </h1>

              <div className="mt-3 flex items-center gap-3 text-sm">
                <span className="inline-flex items-center gap-1 font-medium text-neutral-900">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {product.rating_avg}
                </span>
                <span className="text-neutral-400">·</span>
                <span className="text-neutral-500">{product.review_count} reviews</span>
                <span className="text-neutral-400">·</span>
                <span className={product.stock > 0 ? "text-emerald-700 font-medium" : "text-rose-600 font-medium"}>
                  {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                </span>
              </div>

              <p className="mt-5 text-3xl font-semibold tabular-nums text-neutral-900">
                ${product.price}
              </p>

              <p className="mt-4 text-sm leading-relaxed text-neutral-600">
                {product.description}
              </p>

              {/* Quantity + Add to Bag */}
              <div className="mt-6 flex items-center gap-3">
                <div className="flex items-center rounded-full border border-neutral-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-3.5 py-2 text-sm font-medium text-neutral-700 hover:text-neutral-900"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-medium tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    className="px-3.5 py-2 text-sm font-medium text-neutral-700 hover:text-neutral-900"
                  >
                    +
                  </button>
                </div>

                <button
                  disabled={product.stock === 0 || adding}
                  onClick={handleAddToCart}
                  className="flex-1 rounded-full bg-neutral-900 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:bg-neutral-300"
                >
                  {product.stock === 0 ? "Sold Out" : adding ? "Adding..." : "Add to Bag"}
                </button>
              </div>
            </div>

            {/* Technical Specs */}
            {Object.keys(product.specs || {}).length > 0 && (
              <div className="mt-8 border-t border-neutral-200 pt-5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Specifications
                </h2>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  {Object.entries(product.specs).map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-neutral-100 py-1.5 col-span-2 sm:col-span-1">
                      <dt className="capitalize text-neutral-500">{k.replace(/_/g, " ")}</dt>
                      <dd className="font-medium text-neutral-900">
                        {Array.isArray(v) ? v.join(", ") : String(v)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>

        {/* Reviews & Q&A Grid */}
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Customer Reviews */}
          <section className="rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-7">
            <h2 className="text-lg font-semibold text-neutral-900">
              Customer Reviews ({product.reviews.length})
            </h2>

            <form onSubmit={handleReviewSubmit} className="mt-4 space-y-3 rounded-xl bg-neutral-50 p-4 border border-neutral-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
                  Write a Review
                </span>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Stars
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Headline (e.g., Great battery life)"
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              />
              <textarea
                required
                rows={2}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with this product..."
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="rounded-full bg-neutral-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                {submittingReview ? "Posting..." : "Post Review"}
              </button>
            </form>

            <div className="mt-6 divide-y divide-neutral-100">
              {product.reviews.length === 0 ? (
                <p className="py-6 text-sm text-neutral-500">No reviews yet. Be the first to review.</p>
              ) : (
                product.reviews.map((rev) => (
                  <div key={rev.id} className="py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-neutral-900">{rev.author_name}</span>
                        {rev.is_verified_purchase && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                            <ShieldCheck className="h-3 w-3" /> Verified Buyer
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-700">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {rev.rating}/5
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-neutral-900">{rev.title}</p>
                    <p className="mt-1 text-sm text-neutral-600">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Product Q&A */}
          <section className="rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-5">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-neutral-500" />
              <h2 className="text-lg font-semibold text-neutral-900">
                Questions &amp; Answers ({product.questions.length})
              </h2>
            </div>

            <form onSubmit={handleQuestionSubmit} className="mt-4 flex gap-2">
              <input
                type="text"
                required
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Ask about compatibility, sizing..."
                className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingQuestion}
                className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                Ask
              </button>
            </form>

            <div className="mt-6 divide-y divide-neutral-100">
              {product.questions.length === 0 ? (
                <p className="py-6 text-sm text-neutral-500">No questions asked yet.</p>
              ) : (
                product.questions.map((q) => (
                  <div key={q.id} className="py-4">
                    <p className="text-sm font-medium text-neutral-900">Q: {q.question}</p>
                    <p className="mt-0.5 text-[11px] text-neutral-400">Asked by {q.author_name}</p>
                    {q.answer ? (
                      <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-neutral-50 p-2.5 text-xs text-neutral-700">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{q.answer}</span>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs italic text-neutral-400">Awaiting seller response</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
