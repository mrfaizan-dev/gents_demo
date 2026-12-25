/** Shared product, cart, chat and backend status types. */
export interface GentsProduct {
  id: string;
  name: string;
  category?: string;
  product_type?: string;
  price_usd: number | string;
  regular_price_usd?: number | string | null;
  description?: string;
  includes?: string[];
  variants?: string[];
  tags?: string[];
  image_url?: string | null;
  product_url?: string | null;
  special_note?: string;
  on_sale?: boolean;
  collection_badges?: string[];
  is_standalone_razor?: boolean;
  contains_razor?: boolean;
  availability?: string;
}

export interface CartItem {
  product: GentsProduct;
  quantity: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
  products?: GentsProduct[];
  isError?: boolean;
}

export interface BackendHealthStatus {
  state: "online" | "checking" | "offline";
  url: string;
  message?: string;
}
