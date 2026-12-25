"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Gift,
  Leaf,
  Menu,
  Minus,
  Plus,
  Scissors,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  User,
  X,
} from "lucide-react";
import ConciergeWidget from "@/components/concierge/ConciergeWidget";
import {
  ANNOUNCEMENTS,
  CATALOG_CATEGORIES,
  CATALOG_PRODUCTS,
  REWARD_TIERS,
  SHAVING_STEPS,
  calculateRewardsPreview,
  filterCatalogProducts,
  type CatalogCategoryId,
} from "@/data/catalog";
import type { CartItem, GentsProduct } from "@/types/concierge";

const NAV_ROW_1 = [
  { label: "HOME", action: "top" as const },
  { label: "ALL PRODUCTS", action: "cat-all" as const },
  { label: "SHAVING & GROOMING GIFT SETS", action: "cat-shaving_kits" as const },
  { label: "DOVO STRAIGHT RAZORS", action: "cat-razors" as const },
  { label: "SHAVING RAZORS & BRUSHES", action: "cat-razors" as const },
  { label: "BRUSHES & COMBS", action: "cat-beard" as const },
];

const NAV_ROW_2 = [
  { label: "BEARD CARE", action: "cat-beard" as const },
  { label: "SOAPS, BALMS & WAXES", action: "cat-travel" as const },
  { label: "ACCESSORIES", action: "cat-travel" as const },
  { label: "WHOLESALE INQUIRIES", action: "wholesale" as const },
  { label: "OUR STORY", action: "story" as const },
  { label: "PURCHASE ON FAIRE", action: "store" as const },
];

function StoreProductImage({
  src,
  alt,
  category,
}: {
  src?: string | null;
  alt: string;
  category?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-neutral-100 text-neutral-400">
        <span className="font-serif text-xl tracking-[0.22em]">GENTS</span>
        <span className="text-[10px] uppercase tracking-widest">
          {(category || "Collection").replaceAll("_", " ")}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-contain p-5 transition-transform duration-300 group-hover:scale-105"
    />
  );
}

export default function Storefront() {
  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const [activeNav, setActiveNav] = useState("HOME");
  const [selectedCategory, setSelectedCategory] =
    useState<CatalogCategoryId>("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  // Shopping Bag (demo state with exact backend US rewards calculator math)
  const [bagOpen, setBagOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [bagNotice, setBagNotice] = useState<string | null>(null);

  // AI Concierge state
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const visibleProducts = useMemo(
    () => filterCatalogProducts(CATALOG_PRODUCTS, selectedCategory, searchQuery),
    [selectedCategory, searchQuery]
  );

  const bagCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const bagSubtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + Number(item.product.price_usd) * item.quantity,
        0
      ),
    [cart]
  );

  const rewards = useMemo(
    () => calculateRewardsPreview(bagSubtotal),
    [bagSubtotal]
  );

  function openConciergeWithPrompt(prompt?: string) {
    if (prompt) setPendingPrompt(prompt);
    setConciergeOpen(true);
  }

  function addToBag(product: GentsProduct) {
    setCart((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...current, { product, quantity: 1 }];
    });
    setBagNotice(`Added ${product.name.slice(0, 32)} to demo bag`);
    window.setTimeout(() => setBagNotice(null), 2400);
  }

  function updateQty(productId: string, delta: number) {
    setCart((current) =>
      current
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function handleNavAction(label: string, action: string) {
    setActiveNav(label);
    setMobileMenuOpen(false);

    if (action === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (action.startsWith("cat-")) {
      const cat = action.replace("cat-", "") as CatalogCategoryId;
      setSelectedCategory(cat);
      document
        .getElementById("catalog")
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (action === "wholesale") {
      openConciergeWithPrompt(
        "I run a barbershop and would like to enquire about wholesale."
      );
      return;
    }
    if (action === "story") {
      document.getElementById("story")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (action === "store") {
      document
        .getElementById("rewards")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  }

  return (
    <div id="top" className="min-h-screen bg-white text-neutral-950">
      {/* Clear top Demo Site & AI Preview notice */}
      <div className="border-b border-neutral-200 bg-neutral-100 px-3 py-1.5 text-center text-[11px] text-neutral-800 sm:px-8 sm:text-[11.5px]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span>
            <strong className="font-semibold uppercase tracking-[0.12em] text-black">
              Demo Site &amp; AI Preview
            </strong>{" "}
            — This website and AI Concierge are currently a demonstration preview and can be connected as a full live store.
          </span>
          <button
            type="button"
            onClick={() => openConciergeWithPrompt()}
            className="inline-flex items-center gap-1 font-semibold text-black underline underline-offset-2 hover:text-neutral-600 whitespace-nowrap"
          >
            <Sparkles size={11} />
            Try AI Demo
          </button>
        </div>
      </div>

      {/* Top solid black announcement bar matching screenshot */}
      <div className="flex h-9 items-center justify-between bg-black px-3 text-white sm:px-8">
        <button
          type="button"
          onClick={() =>
            setAnnouncementIdx(
              (prev) => (prev - 1 + ANNOUNCEMENTS.length) % ANNOUNCEMENTS.length
            )
          }
          aria-label="Previous announcement"
          className="flex h-7 w-7 items-center justify-center text-neutral-400 transition-colors hover:text-white"
        >
          <ChevronLeft size={14} />
        </button>
        <p className="truncate px-2 text-center text-[11px] font-medium tracking-[0.06em] sm:text-[12px]">
          {ANNOUNCEMENTS[announcementIdx]}
        </p>
        <button
          type="button"
          onClick={() =>
            setAnnouncementIdx((prev) => (prev + 1) % ANNOUNCEMENTS.length)
          }
          aria-label="Next announcement"
          className="flex h-7 w-7 items-center justify-center text-neutral-400 transition-colors hover:text-white"
        >
          <ChevronRight size={14} />
        </button>
      </div>

      {/* Exact pure white header with centered GENTS emblem, right icons, and 2-row uppercase nav */}
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <div className="relative flex h-16 items-center justify-between">
            {/* Mobile menu button */}
            <div className="flex items-center lg:w-28">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="flex h-10 w-10 items-center justify-center text-neutral-900 lg:hidden"
              >
                <Menu size={20} />
              </button>
            </div>

            {/* Centered GENTS monogram emblem */}
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                handleNavAction("HOME", "top");
              }}
              aria-label="GENTS Home"
              className="flex flex-col items-center justify-center border border-black px-2 py-0.5 transition-opacity hover:opacity-75"
            >
              <span className="font-serif text-[13px] font-bold leading-none tracking-[0.16em] text-black">
                GENTS
              </span>
              <span className="mt-0.5 text-[6px] font-medium uppercase tracking-[0.22em] text-neutral-600">
                EST. 2008
              </span>
            </a>

            {/* Right icon trio: Search, Account, Bag */}
            <div className="flex items-center justify-end gap-1 lg:w-28 sm:gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                aria-label="Search products"
                className="flex h-9 w-9 items-center justify-center text-neutral-900 transition-opacity hover:opacity-60"
              >
                <Search size={18} strokeWidth={1.6} />
              </button>
              <button
                type="button"
                onClick={() => setAccountOpen(true)}
                aria-label="Demo preview information"
                className="flex h-9 w-9 items-center justify-center text-neutral-900 transition-opacity hover:opacity-60"
              >
                <User size={18} strokeWidth={1.6} />
              </button>
              <button
                type="button"
                onClick={() => setBagOpen(true)}
                aria-label={`Open shopping bag (${bagCount} items)`}
                className="relative flex h-9 w-9 items-center justify-center text-neutral-900 transition-opacity hover:opacity-60"
              >
                <ShoppingBag size={18} strokeWidth={1.6} />
                {bagCount > 0 && (
                  <span className="absolute -right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-black px-1 text-[9px] font-semibold text-white tabular-nums">
                    {bagCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Exact 2-row centered desktop navigation matching screenshot */}
          <nav
            aria-label="Main storefront navigation"
            className="hidden flex-col items-center gap-3 pb-4 pt-1 lg:flex"
          >
            <div className="flex items-center justify-center gap-6 xl:gap-8">
              {NAV_ROW_1.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNavAction(item.label, item.action)}
                  className={`whitespace-nowrap pb-1 text-[11px] font-medium tracking-[0.14em] transition-colors ${
                    activeNav === item.label
                      ? "border-b border-black text-black"
                      : "text-neutral-800 hover:text-black"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-center gap-6 xl:gap-8">
              {NAV_ROW_2.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNavAction(item.label, item.action)}
                  className={`whitespace-nowrap pb-1 text-[11px] font-medium tracking-[0.14em] transition-colors ${
                    activeNav === item.label
                      ? "border-b border-black text-black"
                      : "text-neutral-800 hover:text-black"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </nav>
        </div>

        {/* Inline search bar */}
        {searchOpen && (
          <div className="border-t border-neutral-200 bg-white px-4 py-3 sm:px-8">
            <div className="mx-auto flex max-w-2xl items-center gap-2 border border-neutral-300 px-3 py-2 focus-within:border-black">
              <Search size={16} className="text-neutral-500" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedCategory("all");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    document
                      .getElementById("catalog")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                placeholder="Search razors, DOVO, shaving kits, beard care..."
                className="w-full bg-transparent text-[13px] text-neutral-950 outline-none placeholder:text-neutral-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-neutral-400 hover:text-black"
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="ml-1 text-[11px] font-medium uppercase tracking-wider text-neutral-600 hover:text-black"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main>
        {/* Full-width Monochrome Luxury Hero Banner matching screenshot */}
        <section className="relative h-[460px] w-full overflow-hidden bg-black sm:h-[520px] lg:h-[560px]">
          <img
            src="/images/gents-hero.svg"
            alt="GENTS luxury black and white grooming collection with aftershave balm, shaving brush, safety razor and watch"
            className="h-full w-full object-cover object-right"
            fetchPriority="high"
          />
          {/* Subtle measured dark scrim so text stays crystal sharp at all viewport widths */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/15" />

          <div className="relative z-10 mx-auto flex h-full max-w-[1440px] items-center px-6 sm:px-10 lg:px-16">
            <div className="flex w-full max-w-3xl flex-col items-start gap-8 md:flex-row md:items-center md:gap-12">
              {/* Left Heritage Crest Wordmark matching screenshot */}
              <div className="hidden shrink-0 flex-col items-center md:flex">
                <div className="flex h-28 w-28 flex-col items-center justify-center border-2 border-white/90 bg-black/40 backdrop-blur-[2px]">
                  <span className="font-serif text-[26px] font-bold tracking-[0.14em] text-white">
                    GENTS
                  </span>
                  <span className="mt-1 text-[8px] uppercase tracking-[0.28em] text-neutral-300">
                    Barbershop
                  </span>
                </div>
                <span className="mt-2 font-serif text-[26px] font-bold leading-none tracking-[0.16em] text-white">
                  GENTS
                </span>
              </div>

              {/* Center Hero Headline matching screenshot */}
              <div className="text-left">
                <p className="text-[12px] font-medium uppercase tracking-[0.42em] text-neutral-200 sm:text-[15px]">
                  The Essence of a
                </p>
                <h1 className="mt-2 text-[clamp(42px,6vw,78px)] font-bold leading-[0.95] tracking-[0.06em] text-white">
                  GENTLEMAN
                </h1>
                <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.3em] text-neutral-300 sm:text-[13px]">
                  Style <span className="mx-2 text-neutral-500">•</span>{" "}
                  Grooming <span className="mx-2 text-neutral-500">•</span>{" "}
                  Lifestyle
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openConciergeWithPrompt()}
                    className="inline-flex h-11 items-center gap-2 bg-white px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-black transition-colors hover:bg-neutral-200 whitespace-nowrap"
                  >
                    <Sparkles size={14} />
                    Try AI Concierge
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavAction("ALL PRODUCTS", "cat-all")}
                    className="inline-flex h-11 items-center gap-2 border border-white/60 bg-black/30 px-6 text-[11px] font-medium uppercase tracking-[0.14em] text-white backdrop-blur-[2px] transition-colors hover:border-white hover:bg-white/10 whitespace-nowrap"
                  >
                    Explore Collection
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Exact 4-column Trust Strip with hairline dividers matching screenshot */}
        <section
          aria-label="Store benefits"
          className="border-b border-neutral-200 bg-white"
        >
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 divide-y divide-neutral-200 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {[
              {
                icon: Truck,
                title: "Free shipping over $20",
                sub: "On all US orders",
              },
              {
                icon: Scissors,
                title: "Made by a barbershop",
                sub: "Open since 2008",
              },
              {
                icon: Leaf,
                title: "Natural ingredients",
                sub: "No parabens or sulfates",
              },
              {
                icon: ShieldCheck,
                title: "Secure checkout",
                sub: "Encrypted by Shopify",
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`flex items-center justify-center gap-3.5 px-6 py-5 sm:justify-start lg:justify-center ${
                    idx < 2 ? "sm:border-b sm:border-neutral-200 lg:border-b-0" : ""
                  } ${idx % 2 === 1 ? "sm:border-l sm:border-neutral-200 lg:border-l-0" : ""}`}
                >
                  <Icon
                    size={20}
                    strokeWidth={1.4}
                    className="shrink-0 text-neutral-500"
                  />
                  <div>
                    <div className="text-[13px] font-semibold text-neutral-900">
                      {item.title}
                    </div>
                    <div className="text-[11.5px] text-neutral-500">
                      {item.sub}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Clear, tasteful Demo Notice Banner requested by user */}
        <section className="border-b border-neutral-200 bg-neutral-50">
          <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:px-8">
            <p className="text-[12.5px] leading-relaxed text-neutral-700">
              <strong className="font-semibold text-black">
                Client Preview Demo:
              </strong>{" "}
              This is an interactive demonstration storefront with the new GENTS
              AI Concierge. Full live Shopify inventory sync, checkout, and
              automated wholesale CRM can be connected for production launch.
            </p>
            <button
              type="button"
              onClick={() => openConciergeWithPrompt()}
              className="inline-flex shrink-0 items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-black underline underline-offset-4 hover:text-neutral-600 whitespace-nowrap"
            >
              Open AI Demo
              <ArrowUpRight size={13} />
            </button>
          </div>
        </section>

        {/* Interactive Product Collection (all 23 products from supplied products.json) */}
        <section
          id="catalog"
          className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 lg:py-20"
        >
          <div className="flex flex-col items-start justify-between gap-6 border-b border-neutral-200 pb-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">
                Curated Demo Snapshot · 23 Items
              </p>
              <h2 className="mt-2 font-serif text-[32px] font-medium tracking-tight text-black sm:text-[38px]">
                The GENTS Collection
              </h2>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
              {CATALOG_CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`h-9 px-4 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors whitespace-nowrap ${
                      isActive
                        ? "bg-black text-white"
                        : "border border-neutral-300 bg-white text-neutral-700 hover:border-black hover:text-black"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {searchQuery && (
            <div className="mt-4 flex items-center justify-between text-[12.5px] text-neutral-600">
              <span>
                Showing <strong className="text-black">{visibleProducts.length}</strong>{" "}
                results for &ldquo;{searchQuery}&rdquo;
              </span>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="font-medium text-black underline underline-offset-2"
              >
                Reset search
              </button>
            </div>
          )}

          {visibleProducts.length === 0 ? (
            <div className="my-12 border border-neutral-200 bg-neutral-50 px-6 py-12 text-center">
              <p className="text-[14px] text-neutral-700">
                No products matched your current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setSearchQuery("");
                }}
                className="mt-4 h-10 bg-black px-5 text-[11px] font-medium uppercase tracking-widest text-white"
              >
                Show All Products
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {visibleProducts.map((product) => {
                const price = Number(product.price_usd);
                const regularPrice = Number(product.regular_price_usd);
                const regular =
                  product.regular_price_usd != null &&
                  product.regular_price_usd !== "" &&
                  Number.isFinite(regularPrice) &&
                  regularPrice > price
                    ? regularPrice
                    : null;

                return (
                  <article
                    key={product.id}
                    className="group flex flex-col border border-transparent transition-colors hover:border-neutral-200"
                  >
                    <a
                      href={product.product_url || "https://gentsbarbershopspa.myshopify.com/"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative aspect-[4/4] w-full overflow-hidden bg-neutral-100"
                    >
                      <StoreProductImage
                        src={product.image_url}
                        alt={product.name}
                        category={product.category}
                      />
                      {product.on_sale && (
                        <span className="absolute left-3 top-3 bg-black px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-white">
                          {product.collection_badges?.[0] || "Sale"}
                        </span>
                      )}
                    </a>

                    <div className="flex flex-1 flex-col pt-4 pb-2 px-1">
                      <span className="text-[10.5px] uppercase tracking-[0.14em] text-neutral-500">
                        {(product.category || "GENTS").replaceAll("_", " ")}
                      </span>
                      <h3 className="mt-1.5 line-clamp-2 min-h-[42px] text-[14px] font-semibold leading-snug text-neutral-950">
                        {product.name}
                      </h3>
                      <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                        <span className="text-[15px] font-semibold text-black">
                          ${price.toFixed(2)}
                        </span>
                        {regular && (
                          <span className="text-[12px] text-neutral-400 line-through">
                            ${regular.toFixed(2)}
                          </span>
                        )}
                      </div>

                      <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                        <button
                          type="button"
                          onClick={() => addToBag(product)}
                          className="inline-flex h-9 items-center justify-center gap-1.5 bg-black px-3 text-[10.5px] font-medium uppercase tracking-[0.1em] text-white transition-colors hover:bg-neutral-800 whitespace-nowrap"
                        >
                          <ShoppingBag size={12} />
                          Add to Bag
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openConciergeWithPrompt(
                              `Tell me about "${product.name}" ($${price.toFixed(2)}) and what rewards I can unlock with it.`
                            )
                          }
                          className="inline-flex h-9 items-center justify-center gap-1 border border-neutral-300 bg-white px-2 text-[10.5px] font-medium uppercase tracking-[0.1em] text-neutral-900 transition-colors hover:border-black whitespace-nowrap"
                        >
                          <Sparkles size={12} />
                          Ask AI
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Automatic US Rewards Section */}
        <section id="rewards" className="bg-black py-16 text-white lg:py-20">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-400">
                  Automatic Checkout Rewards · US Orders
                </p>
                <h2 className="mt-2 font-serif text-[32px] font-medium tracking-tight text-white sm:text-[40px]">
                  No codes required. Rewards stack automatically.
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  openConciergeWithPrompt(
                    "Calculate GENTS rewards on a $65 US order"
                  )
                }
                className="inline-flex h-11 shrink-0 items-center gap-2 border border-white/50 px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:border-white hover:bg-white hover:text-black whitespace-nowrap"
              >
                <Sparkles size={14} />
                Test Rewards in AI
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {REWARD_TIERS.map((tier) => (
                <div
                  key={tier.label}
                  className="border border-neutral-800 bg-neutral-950 p-6"
                >
                  <span className="text-[10px] uppercase tracking-[0.2em] text-neutral-400">
                    Spend {tier.label}+
                  </span>
                  <div className="mt-2 font-serif text-[34px] font-medium text-white tabular-nums">
                    {tier.label}
                  </div>
                  <h3 className="mt-1 text-[14px] font-semibold text-white">
                    {tier.title}
                  </h3>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-neutral-400">
                    {tier.description}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-5 text-[11.5px] text-neutral-500">
              Published US reward rules calculated on original merchandise
              subtotal before tax and shipping. Final application is confirmed
              by Shopify checkout.
            </p>
          </div>
        </section>

        {/* Heritage Story & 5-Step Traditional Shave */}
        <section
          id="story"
          className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 lg:py-24"
        >
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="relative overflow-hidden bg-neutral-100">
              <img
                src="/images/gents-barbershop.svg"
                alt="Traditional barber lathering shaving soap with a classic wooden brush"
                className="h-full min-h-[340px] w-full object-cover"
                loading="lazy"
              />
            </div>

            <div className="flex flex-col justify-center">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">
                Warwick, Rhode Island · Est. 2008
              </p>
              <h2 className="mt-2 font-serif text-[34px] font-medium leading-tight tracking-tight text-black sm:text-[42px]">
                Old-school craft. Modern concierge guidance.
              </h2>
              <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-neutral-600">
                GENTS Barbershop &amp; Spa opened in 2008 with a clear promise:
                bring back the patience and craft of a real barbershop shave.
                Now paired with a dedicated AI concierge so shoppers find the
                right razor, starter kit, and rewards in seconds.
              </p>

              <div className="mt-8 border-t border-neutral-200">
                {SHAVING_STEPS.map((step) => (
                  <div
                    key={step.number}
                    className="grid grid-cols-[44px_1fr] gap-3 border-b border-neutral-200 py-3.5"
                  >
                    <span className="font-serif text-[16px] text-neutral-400 tabular-nums">
                      {step.number}
                    </span>
                    <div>
                      <h3 className="text-[14px] font-semibold text-neutral-950">
                        {step.title}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-neutral-600">
                        {step.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() =>
                    openConciergeWithPrompt(
                      "I'm new to wet shaving. Which GENTS starter kit do you recommend?"
                    )
                  }
                  className="inline-flex h-11 items-center gap-2 bg-black px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 whitespace-nowrap"
                >
                  <Gift size={14} />
                  Get Personalized Kit Advice
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Monochrome Footer with explicit Demo -> Production message */}
      <footer className="border-t border-neutral-200 bg-neutral-950 text-white">
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="inline-flex flex-col items-center border border-white/80 px-3 py-1">
                <span className="font-serif text-[20px] font-bold tracking-[0.16em]">
                  GENTS
                </span>
                <span className="text-[7px] uppercase tracking-[0.26em] text-neutral-400">
                  Barbershop &amp; Spa
                </span>
              </div>
              <p className="mt-4 max-w-md text-[13px] leading-relaxed text-neutral-400">
                Fine grooming essentials crafted by a working barbershop since
                2008. Ships from Warwick, Rhode Island.
              </p>
              <div className="mt-5 border border-neutral-800 bg-neutral-900/70 p-3.5 text-[12px] leading-relaxed text-neutral-300">
                <strong className="font-semibold text-white">
                  Demo Storefront Notice:
                </strong>{" "}
                Built for client preview to showcase the GENTS AI Concierge
                experience. Can be upgraded to a full live website with real
                Shopify inventory, checkout, customer accounts, and automated
                wholesale CRM.
              </div>
            </div>

            <div>
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                Explore
              </h4>
              <ul className="mt-4 space-y-2.5 text-[13px] text-neutral-300">
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavAction("ALL PRODUCTS", "cat-all")}
                    className="hover:text-white"
                  >
                    All Products
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavAction("OUR STORY", "story")}
                    className="hover:text-white"
                  >
                    Our Story &amp; Shave Ritual
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavAction("PURCHASE ON FAIRE", "store")}
                    className="hover:text-white"
                  >
                    US Automatic Rewards
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openConciergeWithPrompt()}
                    className="hover:text-white"
                  >
                    Launch AI Concierge
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                Contact &amp; Store
              </h4>
              <ul className="mt-4 space-y-2.5 text-[13px] text-neutral-300">
                <li>
                  <a
                    href="mailto:gentsbarberspa@gmail.com"
                    className="hover:text-white"
                  >
                    gentsbarberspa@gmail.com
                  </a>
                </li>
                <li>
                  <a href="tel:+18605759405" className="hover:text-white">
                    (860) 575-9405
                  </a>
                </li>
                <li>
                  <a
                    href="https://gentsbarbershopspa.myshopify.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Official Shopify Store <ArrowUpRight size={13} />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-neutral-800 pt-6 text-[11px] uppercase tracking-[0.14em] text-neutral-500 sm:flex-row sm:items-center">
            <span>© 2026 GENTS (GBS) · Interactive Demo Preview</span>
            <span>Warwick, Rhode Island</span>
          </div>
        </div>
      </footer>

      {/* Subtle add-to-bag toast */}
      {bagNotice && (
        <div className="fixed bottom-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 bg-black px-4 py-2.5 text-[12px] text-white shadow-xl sm:bottom-6 sm:left-6 sm:translate-x-0">
          <span>{bagNotice}</span>
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="font-semibold underline underline-offset-2"
          >
            View bag
          </button>
        </div>
      )}

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-neutral-200 px-5">
              <span className="font-serif text-[18px] font-bold tracking-[0.14em]">
                GENTS
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-9 w-9 items-center justify-center"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <div className="flex flex-col divide-y divide-neutral-100">
                {[...NAV_ROW_1, ...NAV_ROW_2].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleNavAction(item.label, item.action)}
                    className="py-3.5 text-left text-[12px] font-medium tracking-[0.12em] text-neutral-900"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openConciergeWithPrompt();
                }}
                className="mt-6 flex h-11 w-full items-center justify-center gap-2 bg-black text-[11px] font-semibold uppercase tracking-[0.14em] text-white"
              >
                <Sparkles size={14} className="text-amber-200" />
                Open AI Concierge
              </button>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 bg-black/40"
          />
        </div>
      )}

      {/* Demo Shopping Bag Drawer with Live Automatic US Rewards Calculator */}
      {bagOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          <button
            type="button"
            aria-label="Close bag"
            onClick={() => setBagOpen(false)}
            className="flex-1 bg-black/40 backdrop-blur-[1px]"
          />
          <aside className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-neutral-200 px-5">
              <div className="flex items-center gap-2">
                <ShoppingBag size={18} />
                <h2 className="text-[14px] font-semibold uppercase tracking-[0.12em]">
                  Demo Bag ({bagCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                aria-label="Close shopping bag"
                className="flex h-9 w-9 items-center justify-center hover:bg-neutral-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Live US rewards bar */}
            <div className="border-b border-neutral-200 bg-neutral-50 px-5 py-3.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-medium text-neutral-900">
                  {rewards.nextTier
                    ? `Add $${rewards.amountToNextTier.toFixed(2)} for ${rewards.nextTier.title}`
                    : "All published US reward tiers unlocked"}
                </span>
                <span className="tabular-nums text-neutral-500">
                  ${bagSubtotal.toFixed(0)} / $100
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full bg-neutral-200">
                <div
                  className="h-full bg-black transition-all duration-300"
                  style={{ width: `${rewards.progressPercent}%` }}
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-neutral-600">
                <span className={rewards.freeShipping ? "font-semibold text-black" : ""}>
                  $20 Free Ship
                </span>
                <span className={rewards.discountAmount > 0 ? "font-semibold text-black" : ""}>
                  $25 25% Off
                </span>
                <span className={rewards.freeTravelGift ? "font-semibold text-black" : ""}>
                  $60 Free Gift
                </span>
                <span className={rewards.freeWatch ? "font-semibold text-black" : ""}>
                  $100 Free Watch
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag size={28} className="text-neutral-300" />
                  <p className="mt-3 text-[13.5px] text-neutral-600">
                    Your demo bag is empty.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setBagOpen(false);
                      openConciergeWithPrompt("Show me GENTS razors under $50");
                    }}
                    className="mt-4 inline-flex h-10 items-center gap-2 bg-black px-5 text-[11px] font-medium uppercase tracking-widest text-white"
                  >
                    <Sparkles size={13} className="text-amber-200" />
                    Ask AI to Recommend
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-neutral-200">
                  {cart.map(({ product, quantity }) => (
                    <div key={product.id} className="flex gap-3.5 py-4">
                      <div className="h-20 w-20 shrink-0 overflow-hidden bg-neutral-100">
                        <StoreProductImage
                          src={product.image_url}
                          alt={product.name}
                          category={product.category}
                        />
                      </div>
                      <div className="flex flex-1 flex-col">
                        <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-neutral-950">
                          {product.name}
                        </h3>
                        <span className="mt-1 text-[13px] font-medium tabular-nums text-neutral-700">
                          ${Number(product.price_usd).toFixed(2)}
                        </span>
                        <div className="mt-auto flex items-center justify-between pt-2">
                          <div className="flex items-center border border-neutral-300">
                            <button
                              type="button"
                              onClick={() => updateQty(product.id, -1)}
                              aria-label="Decrease quantity"
                              className="flex h-7 w-7 items-center justify-center hover:bg-neutral-100"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="w-7 text-center text-[12px] tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(product.id, 1)}
                              aria-label="Increase quantity"
                              className="flex h-7 w-7 items-center justify-center hover:bg-neutral-100"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => updateQty(product.id, -quantity)}
                            aria-label="Remove item"
                            className="text-neutral-400 hover:text-black"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="shrink-0 space-y-2.5 border-t border-neutral-200 bg-neutral-50 px-5 py-4">
                <div className="flex justify-between text-[12.5px] text-neutral-600 tabular-nums">
                  <span>Original subtotal</span>
                  <span>${rewards.subtotal.toFixed(2)}</span>
                </div>
                {rewards.discountAmount > 0 && (
                  <div className="flex justify-between text-[12.5px] font-medium text-emerald-700 tabular-nums">
                    <span>Estimated 25% discount</span>
                    <span>−${rewards.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-neutral-200 pt-2 text-[14.5px] font-semibold text-black tabular-nums">
                  <span>Estimated total</span>
                  <span>${rewards.finalSubtotal.toFixed(2)}</span>
                </div>
                <p className="text-[11px] text-neutral-500">
                  Demo estimate only. Live discounts and checkout are applied on
                  the official Shopify store.
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setBagOpen(false);
                      openConciergeWithPrompt(
                        `Calculate GENTS rewards on a $${rewards.subtotal.toFixed(2)} US order`
                      );
                    }}
                    className="h-10 border border-black bg-white text-[10.5px] font-semibold uppercase tracking-wider text-black hover:bg-neutral-100"
                  >
                    Verify via AI
                  </button>
                  <a
                    href="https://gentsbarbershopspa.myshopify.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 items-center justify-center gap-1 bg-black text-[10.5px] font-semibold uppercase tracking-wider text-white hover:bg-neutral-800"
                  >
                    Shopify Store <ArrowUpRight size={12} />
                  </a>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Demo Info Modal (triggered by User icon in header) */}
      {accountOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="About This Demo"
        >
          <div className="w-full max-w-md border border-neutral-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
                  Client Presentation
                </p>
                <h2 className="mt-1 font-serif text-[24px] font-medium text-black">
                  Interactive Demo Preview
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAccountOpen(false)}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center hover:bg-neutral-100"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-neutral-600">
              This storefront mirrors the official GENTS look and demonstrates
              the new AI Concierge connected to your FastAPI &amp; Celery
              backend. Customer accounts, live Shopify inventory, checkout, and
              automated wholesale CRM are ready to be enabled in the production
              build.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAccountOpen(false);
                  openConciergeWithPrompt();
                }}
                className="h-10 flex-1 bg-black text-[11px] font-semibold uppercase tracking-widest text-white hover:bg-neutral-800"
              >
                Open AI Concierge
              </button>
              <button
                type="button"
                onClick={() => setAccountOpen(false)}
                className="h-10 border border-neutral-300 px-4 text-[11px] font-medium uppercase tracking-widest text-neutral-800 hover:border-black"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Bottom-Right AI Launcher & Half-Screen Slide-Over Drawer */}
      <ConciergeWidget
        isOpen={conciergeOpen}
        onOpen={() => setConciergeOpen(true)}
        onClose={() => setConciergeOpen(false)}
        pendingPrompt={pendingPrompt}
        onClearPendingPrompt={() => setPendingPrompt(null)}
        onAddToBag={addToBag}
      />
    </div>
  );
}
