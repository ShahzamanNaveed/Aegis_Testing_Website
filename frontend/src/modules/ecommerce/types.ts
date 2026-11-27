export interface ProductReview {
  id: number;
  product_id: number;
  user_id: number;
  author_name: string;
  rating: number;
  title: string;
  comment: string;
  is_verified_purchase: boolean;
  created_at: string;
}

export interface ProductQuestion {
  id: number;
  product_id: number;
  user_id: number;
  author_name: string;
  question: string;
  answer: string | null;
  created_at: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  slug: string;
  category: string;
  brand: string;
  description: string;
  specs: Record<string, unknown>;
  price: string;
  stock: number;
  image_url: string;
  rating_avg: string;
  review_count: number;
}

export interface ProductDetail extends Product {
  reviews: ProductReview[];
  questions: ProductQuestion[];
}

export interface PaginatedProducts {
  items: Product[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface CartItem {
  id: number;
  product_id: number;
  product_name: string;
  unit_price: string;
  image_url: string;
  stock: number;
  quantity: number;
  line_total: string;
}

export interface Cart {
  items: CartItem[];
  item_count: number;
  subtotal: string;
}

export interface CouponValidation {
  code: string;
  discount_percent: number;
  min_order_amount: string;
  valid: boolean;
  message: string;
}

export interface OrderItem {
  id: number;
  product_id: number | null;
  product_name: string;
  unit_price: string;
  quantity: number;
}

export interface Order {
  id: number;
  order_number: string;
  user_id: number;
  status: string;
  subtotal: string;
  discount_amount: string;
  total_amount: string;
  coupon_code: string | null;
  shipping_address: string;
  return_reason: string | null;
  created_at: string;
  items: OrderItem[];
}

export interface HelpDoc {
  id: number;
  doc_type: string;
  title: string;
  content: string;
}
