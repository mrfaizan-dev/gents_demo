"use client";

import { useState } from "react";
import { ArrowUpRight, Check, ShoppingBag } from "lucide-react";
import type { GentsProduct } from "@/types/concierge";

function isTrustedShopifyUrl(value: string | undefined | null): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "gentsbarbershopspa.myshopify.com"
    );
  } catch {
    return false;
  }
}

export default function ProductCard({
  product,
  onAddToBag,
}: {
  product: GentsProduct;
  onAddToBag?: (product: GentsProduct) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const productUrl = isTrustedShopifyUrl(product.product_url)
    ? product.product_url
    : "https://gentsbarbershopspa.myshopify.com/";
  const imageUrl = isTrustedShopifyUrl(product.image_url) ? product.image_url : null;
  const price = Number(product.price_usd ?? 0);
  const regularPrice =
    product.regular_price_usd && Number(product.regular_price_usd) > price
      ? Number(product.regular_price_usd)
      : null;

  return (
    <article className="group flex flex-col overflow-hidden border border-neutral-200 bg-white transition-all duration-200 hover:border-neutral-400 hover:shadow-sm">
      <a
        href={productUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="relative flex h-40 w-full items-center justify-center overflow-hidden bg-neutral-100"
        aria-label={`View ${product.name} on the GENTS store`}
      >
        {imageUrl && !imgFailed ? (
          <img
            src={imageUrl}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-1 text-neutral-400">
            <span className="font-serif text-lg tracking-[0.2em]">GENTS</span>
            <span className="text-[10px] uppercase tracking-widest">
              {(product.category || "Collection").replaceAll("_", " ")}
            </span>
          </div>
        )}
        {product.on_sale ? (
          <span className="absolute left-2.5 top-2.5 bg-black px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white">
            Sale
          </span>
        ) : null}
      </a>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-500">
          {(product.category || "GENTS Collection").replaceAll("_", " ")}
        </div>
        <h4 className="mt-1 line-clamp-2 min-h-[38px] text-[13px] font-semibold leading-snug text-neutral-950">
          {product.name}
        </h4>
        {product.description ? (
          <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-neutral-600">
            {product.description}
          </p>
        ) : null}

        {product.includes && product.includes.length > 0 ? (
          <ul className="mt-2.5 space-y-1 border-t border-neutral-100 pt-2">
            {product.includes.slice(0, 3).map((item) => (
              <li
                key={item}
                className="flex items-center gap-1.5 text-[11px] text-neutral-700"
              >
                <Check size={11} className="shrink-0 text-neutral-900" />
                <span className="truncate">{item}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-auto pt-3">
          <div className="flex items-center justify-between gap-2 border-t border-neutral-100 pt-3">
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-[15px] font-semibold text-neutral-950">
              ${price.toFixed(2)}
            </span>
            {regularPrice ? (
              <span className="text-[11px] text-neutral-400 line-through">
                ${regularPrice.toFixed(2)}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            {onAddToBag ? (
              <button
                type="button"
                onClick={() => onAddToBag(product)}
                className="inline-flex h-8 items-center gap-1 border border-neutral-300 bg-white px-2.5 text-[10.5px] font-medium uppercase tracking-wider text-neutral-900 transition-colors hover:border-black hover:bg-neutral-100 whitespace-nowrap"
                title="Add to demo bag"
              >
                <ShoppingBag size={12} />
                Bag
              </button>
            ) : null}
            <a
              href={productUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1 bg-black px-2.5 text-[10.5px] font-medium uppercase tracking-wider text-white transition-colors hover:bg-neutral-800 whitespace-nowrap"
            >
              View
              <ArrowUpRight size={12} />
            </a>
          </div>
        </div>
        </div>

        {product.special_note ? (
          <p className="mt-2 text-[10px] leading-normal text-neutral-500">
            {product.special_note}
          </p>
        ) : null}
      </div>
    </article>
  );
}
