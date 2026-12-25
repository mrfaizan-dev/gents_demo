import productData from "./products.json";
import type { GentsProduct } from "@/types/concierge";

export type CatalogCategoryId = "all" | "shaving_kits" | "razors" | "beard" | "travel";

export const ANNOUNCEMENTS = [
  "Free US shipping on orders over $20",
  "Traditional barbershop grooming, made for home",
  "Shop GENTS Fine Grooming Products",
];

export const CATALOG_CATEGORIES: { id: CatalogCategoryId; label: string }[] = [
  { id: "all", label: "All Products" },
  { id: "shaving_kits", label: "Shaving Kits" },
  { id: "razors", label: "Razors" },
  { id: "beard", label: "Beard Care" },
  { id: "travel", label: "Accessories" },
];

export const CATALOG_PRODUCTS = (productData.products ?? []) as GentsProduct[];

export const REWARD_TIERS = [
  { label: "$20", title: "Free US Shipping", description: "Free shipping on US orders of $20 or more." },
  { label: "$25", title: "25% Off", description: "A 25% discount on the whole order." },
  { label: "$60", title: "Free Travel Gifts", description: "A free travel bag and a bar of Arctic Breeze body soap." },
  { label: "$100", title: "Free GENTS Watch", description: "A free GENTS watch with qualifying US orders." },
];

export const SHAVING_STEPS = [
  { number: "01", title: "Soften", detail: "Apply a hot towel for about sixty seconds to soften the whiskers and prepare the skin." },
  { number: "02", title: "Lather", detail: "Whip real shaving soap with a brush and bowl to build a rich, water-holding lather." },
  { number: "03", title: "Shave", detail: "Use one blade, shave with the grain and apply no pressure. Re-lather if needed." },
  { number: "04", title: "Rinse", detail: "Rinse with cold water and gently pat dry. Never rub." },
  { number: "05", title: "Finish", detail: "Apply aftershave balm while the skin is still damp." },
];

export const QUICK_PROMPTS = [
  { label: "Say hello", prompt: "Hi" },
  { label: "Find a shaving kit", prompt: "Show me GENTS shaving kits under $60" },
  { label: "Shipping fees", prompt: "What are GENTS shipping fees and free shipping rules?" },
  { label: "5-step shave", prompt: "Explain the 5-step traditional GENTS shaving routine" },
  { label: "Return policy", prompt: "What is GENTS' return policy?" },
  { label: "US rewards", prompt: "Explain the GENTS US order rewards thresholds" },
];

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function filterCatalogProducts(
  products: GentsProduct[],
  category: CatalogCategoryId,
  searchQuery: string
): GentsProduct[] {
  const query = normalize(searchQuery);
  return products.filter((product) => {
    const productCategory = (product.category || "").toLowerCase();
    const categoryMatch = (() => {
      switch (category) {
        case "shaving_kits":
          return productCategory === "shaving_kit" || productCategory === "travel_shaving_kit";
        case "razors":
          return product.is_standalone_razor === true || product.contains_razor === true ||
            ["safety_razor", "straight_razor", "shavette"].includes(productCategory);
        case "beard":
          return productCategory === "beard_kit";
        case "travel":
          return ["travel_accessory", "travel_shaving_kit", "shaving_accessory"].includes(productCategory);
        default:
          return true;
      }
    })();
    if (!categoryMatch) return false;
    if (!query) return true;
    const searchable = normalize([
      product.name,
      product.category,
      product.product_type,
      product.description,
      ...(product.tags || []),
      ...(product.variants || []),
    ].filter(Boolean).join(" "));
    return query.split(" ").every((term) => searchable.includes(term));
  });
}

export interface RewardsPreview {
  subtotal: number;
  discountAmount: number;
  finalSubtotal: number;
  freeShipping: boolean;
  freeTravelGift: boolean;
  freeWatch: boolean;
  nextTier: { threshold: number; title: string } | null;
  amountToNextTier: number;
  progressPercent: number;
}

export function calculateRewardsPreview(subtotalValue: number): RewardsPreview {
  const subtotal = Number.isFinite(subtotalValue) ? Math.max(0, subtotalValue) : 0;
  const freeShipping = subtotal >= 20;
  const discountAmount = subtotal >= 25 ? Math.round(subtotal * 0.25 * 100) / 100 : 0;
  const freeTravelGift = subtotal >= 60;
  const freeWatch = subtotal >= 100;
  const tiers = [
    { threshold: 20, title: "Free US Shipping" },
    { threshold: 25, title: "25% Off" },
    { threshold: 60, title: "Free Travel Gifts" },
    { threshold: 100, title: "Free GENTS Watch" },
  ];
  const nextTier = tiers.find((tier) => subtotal < tier.threshold) ?? null;
  const progressPercent = Math.min(100, Math.max(0, (subtotal / 100) * 100));
  return {
    subtotal,
    discountAmount,
    finalSubtotal: Math.max(0, subtotal - discountAmount),
    freeShipping,
    freeTravelGift,
    freeWatch,
    nextTier,
    amountToNextTier: nextTier ? Math.max(0, nextTier.threshold - subtotal) : 0,
    progressPercent,
  };
}
