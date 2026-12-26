import { Link } from "@tanstack/react-router";
import { Check, MessageCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Product, Store } from "@/data/seed";
import { formatPrice, buildWhatsappLink } from "@/lib/store";
import { logWhatsappClick } from "@/lib/whatsapp-clicks";
import { ShareButton } from "@/components/ShareButton";
import { productShareMessage, publicProductUrl } from "@/lib/discovery";
import { productWhatsapp } from "@/lib/product-contact";
import { itemContactMessage } from "@/lib/whatsapp";
import { cardImageUrl } from "@/lib/card-image";
import { AddToBagButton, SaveButton } from "@/components/BagButtons";


export type ProductSelection = { active: boolean; selected: boolean; toggle: () => void };

export function ProductCard({ product, store, selection, compact = false }: { product: Product; store?: Store; selection?: ProductSelection; compact?: boolean }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef({ x: 0, y: 0 });
  const held = useRef(false);
  const cancelHold = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => cancelHold, []);
  const waLink = productWhatsapp(product, store);
  const originalPrice = product.originalPrice;
  const hasPromo =
    product.price > 0 && originalPrice != null && originalPrice > 0 && originalPrice > product.price;
  const discount = hasPromo
    ? Math.round(((originalPrice - product.price) / originalPrice) * 100)
    : 0;
  return (
    <div
      onPointerDown={(e) => {
        if (!selection || e.button !== 0 || (e.target as Element).closest("[data-product-action]")) return;
        held.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        cancelHold();
        if (!selection.active) timer.current = setTimeout(() => { held.current = true; selection.toggle(); }, 500);
      }}
      onPointerMove={(e) => { if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) cancelHold(); }}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onPointerLeave={cancelHold}
      onContextMenu={(e) => { if (selection) e.preventDefault(); }}
      onDragStart={(e) => { if (selection) e.preventDefault(); }}
      className={`group relative block overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)] transition motion-reduce:transition-none hover:-translate-y-1 hover:shadow-[var(--shadow-glow)] ${selection ? "select-none [-webkit-touch-callout:none]" : ""} ${selection?.selected ? "ring-2 ring-primary bg-accent" : ""}`}
    >
      <Link
        to="/produto/$id"
        params={{ id: product.id }}
        aria-label={selection?.active ? `${product.name}, ${selection.selected ? "selecionado" : "não selecionado"}` : product.name}
        onClick={(e) => {
          if (held.current || selection?.active) {
            e.preventDefault();
            e.stopPropagation();
            if (!held.current) selection?.toggle();
            held.current = false;
          }
        }}
        className="absolute inset-0 z-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-[-2px]"
      />
      <div className="pointer-events-none relative aspect-square overflow-hidden bg-muted">
        <img
          draggable={false}
          src={cardImageUrl(product.image)}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        {selection?.active && <span className={`absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-full border-2 ${selection.selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`} aria-hidden="true">{selection.selected && <Check className="h-4 w-4" />}</span>}
        {!selection?.active && <span className="pointer-events-auto absolute bottom-2 left-2 z-10"><SaveButton kind="produto" id={product.id} name={product.name} /></span>}
        {hasPromo && (
          <span className="absolute top-2 right-2 rounded-full bg-destructive px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-destructive-foreground">
            -{discount}%
          </span>
        )}
        {product.featured && (
          <span className="absolute top-2 left-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
            Destaque
          </span>
        )}
      </div>
      <div className={`pointer-events-none relative ${compact ? "p-2" : "p-3"}`}>
        <h3 className={`line-clamp-2 font-semibold leading-tight text-foreground ${compact ? "min-h-8 text-xs" : "text-sm"}`}>{product.name}</h3>
        <div className="mt-2 flex items-baseline gap-2">
          {product.price > 0 ? (
            <p className={`${compact ? "text-sm" : "text-lg"} font-extrabold text-primary`}>{formatPrice(product.price)}</p>
          ) : (
            <p className="text-sm font-semibold text-muted-foreground">A combinar</p>
          )}
          {hasPromo && (
              <p className="text-xs text-muted-foreground line-through">{formatPrice(originalPrice)}</p>
          )}
        </div>
        <div className={`mt-2 flex gap-2 ${compact ? "flex-col" : "items-center justify-between"}`}>
          {store && <p className={`min-w-0 truncate text-muted-foreground ${compact ? "text-[10px]" : "text-xs"}`}>{store.name}</p>}
          {!selection?.active && (
            <span className={`pointer-events-auto relative z-10 flex items-center gap-1.5 ${compact ? "justify-between" : "ml-auto"}`}>
              <span data-product-action onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
                <ShareButton
                  variant="icon"
                  label={`Compartilhar ${product.name}`}
                  title={product.name}
                  text={productShareMessage(product)}
                  url={publicProductUrl(product.id)}
                  imageUrl={product.image}
                />
              </span>
              <AddToBagButton productId={product.id} name={product.name} />
          {waLink && (
            <a
              data-product-action
              href={buildWhatsappLink(waLink, itemContactMessage("produto", product), true)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                if (store) logWhatsappClick({ storeId: store.id, storeName: store.name });
              }}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-whatsapp)] text-[var(--color-whatsapp-foreground)] shadow-sm transition hover:opacity-90"
              aria-label="Conversar no WhatsApp"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
          )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
