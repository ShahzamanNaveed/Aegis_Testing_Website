import { apiRequest } from "../../core/api/httpClient";
import type {
  Cart,
  CategoryCount,
  CouponValidation,
  HelpDoc,
  Order,
  PaginatedProducts,
  ProductDetail,
  ProductQuestion,
  ProductReview,
} from "./types";

export interface ProductListParams {
  search?: string;
  category?: string;
  min_price?: string;
  max_price?: string;
  sort_by?: "newest" | "price_asc" | "price_desc" | "rating";
  page?: number;
  page_size?: number;
}

export const ecommerceApi = {
  listProducts(params: ProductListParams = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== "") {
        query.set(key, String(val));
      }
    });
    const qs = query.toString();
    return apiRequest<PaginatedProducts>(`/api/ecommerce/products${qs ? `?${qs}` : ""}`);
  },

  listCategories() {
    return apiRequest<CategoryCount[]>("/api/ecommerce/categories");
  },

  getProduct(id: number) {
    return apiRequest<ProductDetail>(`/api/ecommerce/products/${id}`);
  },

  createReview(productId: number, payload: { rating: number; title: string; comment: string }) {
    return apiRequest<ProductReview>(`/api/ecommerce/products/${productId}/reviews`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  createQuestion(productId: number, question: string) {
    return apiRequest<ProductQuestion>(`/api/ecommerce/products/${productId}/questions`, {
      method: "POST",
      body: JSON.stringify({ question }),
    });
  },

  getCart() {
    return apiRequest<Cart>("/api/ecommerce/cart");
  },

  addToCart(productId: number, quantity = 1) {
    return apiRequest<Cart>("/api/ecommerce/cart/items", {
      method: "POST",
      body: JSON.stringify({ product_id: productId, quantity }),
    });
  },

  updateCartItem(productId: number, quantity: number) {
    return apiRequest<Cart>(`/api/ecommerce/cart/items/${productId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    });
  },

  removeCartItem(productId: number) {
    return apiRequest<Cart>(`/api/ecommerce/cart/items/${productId}`, {
      method: "DELETE",
    });
  },

  validateCoupon(code: string, subtotal?: string) {
    const qs = subtotal ? `?subtotal=${encodeURIComponent(subtotal)}` : "";
    return apiRequest<CouponValidation>(`/api/ecommerce/coupons/${encodeURIComponent(code)}${qs}`);
  },

  checkout(shipping_address: string, coupon_code?: string) {
    return apiRequest<Order>("/api/ecommerce/orders/checkout", {
      method: "POST",
      body: JSON.stringify({ shipping_address, coupon_code: coupon_code || null }),
    });
  },

  listOrders() {
    return apiRequest<Order[]>("/api/ecommerce/orders");
  },

  updateOrderAddress(orderId: number, shipping_address: string) {
    return apiRequest<Order>(`/api/ecommerce/orders/${orderId}/address`, {
      method: "PATCH",
      body: JSON.stringify({ shipping_address }),
    });
  },

  cancelOrder(orderId: number) {
    return apiRequest<Order>(`/api/ecommerce/orders/${orderId}/cancel`, {
      method: "POST",
    });
  },

  requestReturn(orderId: number, reason: string) {
    return apiRequest<Order>(`/api/ecommerce/orders/${orderId}/return`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  },

  listHelpDocs(docType?: string, search?: string) {
    const query = new URLSearchParams();
    if (docType) query.set("doc_type", docType);
    if (search) query.set("search", search);
    const qs = query.toString();
    return apiRequest<HelpDoc[]>(`/api/ecommerce/help-docs${qs ? `?${qs}` : ""}`);
  },

  chat(payload: {
    message: string;
    history: { role: string; content: string }[];
    product_id?: number | null;
  }) {
    return apiRequest<{ reply: string; model: string }>("/api/ecommerce/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
