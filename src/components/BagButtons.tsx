import { Heart, ShoppingBag } from "lucide-react";
import { bagApi, useBag } from "@/lib/bag-store";
import { addToBag, savedKey, toggleSaved } from "@/lib/session-bag";

/** Salva o produto ou serviço somente nesta visita. */
export function SaveButton({ kind, id, name, variant = "icon" }: { kind: "produto" | "servico"; id: string; name: string; variant?: "icon" | "full" }) {
  const key = savedKey(kind, id);
  const saved = useBag().saved.includes(key);
  return (
    <button
      type="button"
      data-product-action
      aria-pressed={saved}
      aria-label={variant === "icon" ? `Salvar ${name}` : undefined}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); bagApi.update((s) => toggleSaved(s, key)); }}
      className={variant === "icon"
        ? `inline-flex h-7 w-7 items-center justify-center rounded-full bg-background/90 shadow-sm transition hover:bg-background ${saved ? "text-primary" : "text-foreground"}`
        : "inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-3 font-semibold transition hover:bg-muted"}
    >
      <Heart className={`${variant === "icon" ? "h-4 w-4" : "h-5 w-5"} ${saved ? "fill-primary text-primary" : ""}`} />
      {variant === "full" && (saved ? "Salvo" : "Salvar")}
    </button>
  );
}

/** Coloca o produto na sacola da visita; cada toque soma uma unidade. */
export function AddToBagButton({ productId, name, variant = "icon" }: { productId: string; name: string; variant?: "icon" | "full" }) {
  const quantity = useBag().items[productId] ?? 0;
  return (
    <button
      type="button"
      data-product-action
      aria-label={variant === "icon" ? `Adicionar ${name} à sacola` : undefined}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); bagApi.update((s) => addToBag(s, productId)); }}
      className={variant === "icon"
        ? "relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition hover:opacity-90"
        : "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground shadow-[var(--shadow-card)] transition hover:opacity-90"}
    >
      <ShoppingBag className={variant === "icon" ? "h-4 w-4" : "h-5 w-5"} />
      {variant === "full" && (quantity > 0 ? `Na sacola (${quantity}) · adicionar mais` : "Adicionar à sacola")}
      {variant === "icon" && quantity > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-foreground px-1 text-[9px] font-bold text-background">{quantity}</span>}
    </button>
  );
}
