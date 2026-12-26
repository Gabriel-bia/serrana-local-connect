import { Link, useLocation } from "@tanstack/react-router";
import { Heart, Home, Search, ShoppingBag, Store, Wrench } from "lucide-react";
import { useBag } from "@/lib/bag-store";
import { bagCount } from "@/lib/session-bag";

const items = [
  { to: "/", label: "Início", icon: Home },
  { to: "/busca", label: "Buscar", icon: Search },
  { to: "/lojas", label: "Lojas", icon: Store },
  { to: "/prestadores", label: "Serviços", icon: Wrench },
  { to: "/salvos", label: "Salvos", icon: Heart },
  { to: "/sacola", label: "Sacola", icon: ShoppingBag },
] as const;

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const count = bagCount(useBag());
  if (pathname.startsWith("/admin") || pathname.startsWith("/dashboard") || pathname.startsWith("/auth")) return null;

  return (
    <>
      <div className="h-16 md:hidden" aria-hidden="true" />
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_oklch(0.2_0.02_30_/_0.08)] backdrop-blur md:hidden" aria-label="Navegação inferior">
        <div className="grid h-16 grid-cols-6">
          {items.map((item) => {
            const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-medium ${active ? "text-primary" : "text-muted-foreground"}`}
                aria-current={active ? "page" : undefined}
              >
                <span className="relative">
                  <item.icon className="h-5 w-5 shrink-0" />
                  {item.to === "/sacola" && count > 0 && <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground" aria-label={`${count} ${count === 1 ? "item" : "itens"} na sacola`}>{count}</span>}
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
