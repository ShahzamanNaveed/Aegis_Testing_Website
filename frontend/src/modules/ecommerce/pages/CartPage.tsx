import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { ecommerceApi } from "../api";
import type { Cart, CouponValidation } from "../types";

interface CartPageProps {
  onCartChanged: () => void;
}

export function CartPage({ onCartChanged }: CartPageProps) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidation | null>(null);
  const [shippingAddress, setShippingAddress] = useState("221B Baker Street, Apt 4, Seattle, WA 98101");
  const [checkingOut, setCheckingOut] = useState(false);

  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadCart = useCallback(async () => {
    setLoading(true);
    try {
      const data = await ecommerceApi.getCart();
      setCart(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load bag", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadCart();
  }, [loadCart]);

  const handleQtyChange = async (productId: number, qty: number) => {
    try {
      const updated = await ecommerceApi.updateCartItem(productId, qty);
      setCart(updated);
      setAppliedCoupon(null);
      onCartChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update quantity", "error");
    }
  };

  const handleRemove = async (productId: number) => {
    try {
      const updated = await ecommerceApi.removeCartItem(productId);
      setCart(updated);
      setAppliedCoupon(null);
      onCartChanged();
      showToast("Item removed from bag");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to remove item", "error");
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim() || !cart) return;
    try {
      const res = await ecommerceApi.validateCoupon(couponInput.trim(), cart.subtotal);
      setAppliedCoupon(res);
      showToast(res.message, res.valid ? "success" : "error");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Coupon check failed", "error");
    }
  };

  const subtotalNum = Number(cart?.subtotal ?? 0);
  const discountNum =
    appliedCoupon && appliedCoupon.valid
      ? Number(((subtotalNum * appliedCoupon.discount_percent) / 100).toFixed(2))
      : 0;
  const totalNum = Math.max(0, subtotalNum - discountNum);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckingOut(true);
    try {
      const order = await ecommerceApi.checkout(
        shippingAddress,
        appliedCoupon?.valid ? appliedCoupon.code : undefined
      );
      onCartChanged();
      showToast(`Order ${order.order_number} confirmed!`);
      navigate("/ecommerce/orders");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Checkout failed", "error");
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your shopping bag..." />;

  return (
    <div className="bg-[#FAF9F6] min-h-[calc(100vh-112px)] py-10">
      <div className="mx-auto max-w-6xl px-4">
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Shopping Bag</h1>

        {!cart || cart.items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-12 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-neutral-300" />
            <p className="mt-3 text-base font-medium text-neutral-800">Your bag is empty.</p>
            <Link
              to="/ecommerce"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Continue Shopping <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-8 lg:grid-cols-12">
            {/* Cart Items */}
            <div className="space-y-4 lg:col-span-7">
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-4 rounded-2xl border border-neutral-200 bg-white p-4"
                >
                  <Link
                    to={`/ecommerce/products/${item.product_id}`}
                    className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-neutral-100"
                  >
                    <img
                      src={item.image_url || "https://via.placeholder.com/200"}
                      alt={item.product_name}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/ecommerce/products/${item.product_id}`}
                        className="text-sm font-semibold text-neutral-900 hover:underline"
                      >
                        {item.product_name}
                      </Link>
                      <span className="text-sm font-semibold tabular-nums text-neutral-900">
                        ${item.line_total}
                      </span>
                    </div>

                    <p className="text-xs text-neutral-500">${item.unit_price} each</p>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-neutral-200">
                        <button
                          type="button"
                          onClick={() => handleQtyChange(item.product_id, item.quantity - 1)}
                          className="px-3 py-1 text-xs font-medium text-neutral-700"
                        >
                          −
                        </button>
                        <span className="w-7 text-center text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.stock}
                          onClick={() => handleQtyChange(item.product_id, item.quantity + 1)}
                          className="px-3 py-1 text-xs font-medium text-neutral-700 disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemove(item.product_id)}
                        className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary & Checkout */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-neutral-200 bg-white p-6">
                <h2 className="text-base font-semibold text-neutral-900">Order Summary</h2>

                <form onSubmit={handleApplyCoupon} className="mt-4 flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-neutral-400" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Promo code (e.g. WELCOME10)"
                      className="w-full rounded-lg border border-neutral-300 py-2 pl-8 pr-3 text-xs uppercase focus:border-neutral-900 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg border border-neutral-300 px-3.5 py-2 text-xs font-medium text-neutral-800 hover:border-neutral-900"
                  >
                    Apply
                  </button>
                </form>

                <dl className="mt-5 space-y-2.5 border-t border-neutral-100 pt-4 text-sm">
                  <div className="flex justify-between text-neutral-600">
                    <dt>Subtotal ({cart.item_count} items)</dt>
                    <dd className="tabular-nums font-medium text-neutral-900">${cart.subtotal}</dd>
                  </div>
                  {discountNum > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <dt>Discount ({appliedCoupon?.code})</dt>
                      <dd className="tabular-nums font-medium">-${discountNum.toFixed(2)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-neutral-100 pt-3 text-base font-semibold text-neutral-900">
                    <dt>Total</dt>
                    <dd className="tabular-nums">${totalNum.toFixed(2)}</dd>
                  </div>
                </dl>

                <form onSubmit={handleCheckout} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                      Shipping Address
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={checkingOut}
                    className="w-full rounded-full bg-neutral-900 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
                  >
                    {checkingOut ? "Placing Order..." : `Place Order · $${totalNum.toFixed(2)}`}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
