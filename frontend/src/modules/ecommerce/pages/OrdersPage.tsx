import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Package, RotateCcw, XCircle } from "lucide-react";
import { LoadingSpinner } from "../../../core/components/LoadingSpinner";
import { useToast } from "../../../core/components/Toast";
import { ecommerceApi } from "../api";
import type { Order } from "../types";

const STATUS_STYLE: Record<string, string> = {
  confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  shipped: "bg-indigo-50 text-indigo-700 border-indigo-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-neutral-100 text-neutral-600 border-neutral-200",
  return_requested: "bg-orange-50 text-orange-700 border-orange-200",
};

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [addressDraft, setAddressDraft] = useState("");
  const [returningId, setReturningId] = useState<number | null>(null);
  const [returnReason, setReturnReason] = useState("");

  const { showToast } = useToast();

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await ecommerceApi.listOrders();
      setOrders(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load orders", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleSaveAddress = async (orderId: number) => {
    try {
      await ecommerceApi.updateOrderAddress(orderId, addressDraft);
      setEditingId(null);
      showToast("Shipping address updated");
      await loadOrders();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update address", "error");
    }
  };

  const handleCancel = async (orderId: number) => {
    try {
      await ecommerceApi.cancelOrder(orderId);
      showToast("Order cancelled");
      await loadOrders();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not cancel order", "error");
    }
  };

  const handleReturn = async (orderId: number) => {
    if (!returnReason.trim()) return;
    try {
      await ecommerceApi.requestReturn(orderId, returnReason);
      setReturningId(null);
      setReturnReason("");
      showToast("Return request submitted");
      await loadOrders();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not request return", "error");
    }
  };

  if (loading) return <LoadingSpinner label="Loading your orders..." />;

  return (
    <div className="bg-[#FAF9F6] min-h-[calc(100vh-112px)] py-10">
      <div className="mx-auto max-w-5xl px-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Your Orders</h1>
          <Link to="/ecommerce" className="text-sm font-medium text-neutral-600 hover:text-neutral-900 underline">
            Continue Shopping
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-12 text-center">
            <Package className="mx-auto h-10 w-10 text-neutral-300" />
            <p className="mt-3 text-base font-medium text-neutral-800">No orders placed yet.</p>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {orders.map((order) => (
              <div
                key={order.id}
                className="overflow-hidden rounded-2xl border border-neutral-200 bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-100 bg-neutral-50 px-6 py-4">
                  <div className="flex flex-wrap gap-6 text-xs">
                    <div>
                      <span className="block uppercase tracking-wider text-neutral-400">Order #</span>
                      <span className="font-mono font-semibold text-neutral-900">{order.order_number}</span>
                    </div>
                    <div>
                      <span className="block uppercase tracking-wider text-neutral-400">Placed</span>
                      <span className="font-medium text-neutral-700">
                        {new Date(order.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div>
                      <span className="block uppercase tracking-wider text-neutral-400">Total</span>
                      <span className="font-semibold tabular-nums text-neutral-900">${order.total_amount}</span>
                    </div>
                  </div>

                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
                      STATUS_STYLE[order.status] ?? "bg-neutral-100 text-neutral-700 border-neutral-200"
                    }`}
                  >
                    {order.status.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="p-6">
                  <div className="divide-y divide-neutral-100">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between py-2 text-sm">
                        <span className="font-medium text-neutral-900">
                          {item.product_name}{" "}
                          <span className="text-neutral-400">× {item.quantity}</span>
                        </span>
                        <span className="tabular-nums text-neutral-700">${item.unit_price}</span>
                      </div>
                    ))}
                  </div>

                  {Number(order.discount_amount) > 0 && (
                    <div className="mt-2 flex items-center justify-between text-xs text-emerald-700">
                      <span>
                        Promo Discount{order.coupon_code ? ` (${order.coupon_code})` : ""}
                      </span>
                      <span className="tabular-nums font-medium">-${order.discount_amount}</span>
                    </div>
                  )}

                  <div className="mt-4 flex items-start gap-2 border-t border-neutral-100 pt-4 text-xs text-neutral-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-400" />
                    <span>Ship to: {order.shipping_address}</span>
                  </div>

                  {order.return_reason && (
                    <p className="mt-2 text-xs text-orange-700">
                      Return reason: {order.return_reason}
                    </p>
                  )}

                  {/* Actions */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(order.status === "confirmed" || order.status === "pending") && (
                      <>
                        <button
                          onClick={() => {
                            setEditingId(order.id);
                            setAddressDraft(order.shipping_address);
                          }}
                          className="rounded-full border border-neutral-300 px-3.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-900"
                        >
                          Edit Address
                        </button>
                        <button
                          onClick={() => handleCancel(order.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Cancel Order
                        </button>
                      </>
                    )}

                    {order.status === "delivered" && (
                      <button
                        onClick={() => setReturningId(order.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-neutral-300 px-3.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-900"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Request Return
                      </button>
                    )}
                  </div>

                  {editingId === order.id && (
                    <div className="mt-4 flex gap-2">
                      <input
                        type="text"
                        value={addressDraft}
                        onChange={(e) => setAddressDraft(e.target.value)}
                        className="flex-1 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm"
                      />
                      <button
                        onClick={() => handleSaveAddress(order.id)}
                        className="rounded-lg bg-neutral-900 px-4 py-1.5 text-xs font-medium text-white"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {returningId === order.id && (
                    <div className="mt-4 flex gap-2">
                      <input
                        type="text"
                        value={returnReason}
                        onChange={(e) => setReturnReason(e.target.value)}
                        placeholder="Reason for return (e.g., wrong size, defective)"
                        className="flex-1 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm"
                      />
                      <button
                        onClick={() => handleReturn(order.id)}
                        className="rounded-lg bg-neutral-900 px-4 py-1.5 text-xs font-medium text-white"
                      >
                        Submit Return
                      </button>
                      <button
                        onClick={() => setReturningId(null)}
                        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
