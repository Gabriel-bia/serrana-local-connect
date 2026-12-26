import { Link } from "@tanstack/react-router";
import * as Icons from "lucide-react";
import { useMemo } from "react";
import type { Category, ServiceCategory } from "@/data/seed";
import { orderBySeed } from "@/lib/discovery";

type MenuItem = {
  key: string;
  name: string;
  icon: string;
} & (
  | { kind: "product"; slug: string }
  | { kind: "provider"; categoryId: string }
);

export function HomeCategoryMenu({
  productCategories,
  providerCategories,
  seed,
}: {
  productCategories: Category[];
  providerCategories: ServiceCategory[];
  seed: number | null;
}) {
  const items = useMemo(() => {
    const all: MenuItem[] = [
      ...productCategories.map((category) => ({ key: `product:${category.id}`, name: category.name, icon: category.icon, kind: "product" as const, slug: category.slug })),
      ...providerCategories.map((category) => ({ key: `provider:${category.id}`, name: category.name, icon: category.icon, kind: "provider" as const, categoryId: category.id })),
    ];
    return orderBySeed(all, seed, (item) => `menu:${item.key}`);
  }, [productCategories, providerCategories, seed]);

  return (
    <nav className="border-b border-border bg-card" aria-label="Categorias com itens">
      <div className="container mx-auto overflow-x-auto px-4 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex w-max gap-3">
          <Link to="/lojas" className="flex shrink-0 flex-col items-center gap-1.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-primary"><Icons.Store className="h-4 w-4" /></span>
            <span className="w-16 text-center text-[10px] font-medium leading-tight">Lojas</span>
          </Link>
          <Link to="/produtos" className="flex shrink-0 flex-col items-center gap-1.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-primary"><Icons.ShoppingBag className="h-4 w-4" /></span>
            <span className="w-16 text-center text-[10px] font-medium leading-tight">Produtos</span>
          </Link>
          <Link to="/prestadores" search={{ q: "", cat: "", city: "" }} className="flex shrink-0 flex-col items-center gap-1.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-primary"><Icons.Wrench className="h-4 w-4" /></span>
            <span className="w-16 text-center text-[10px] font-medium leading-tight">Serviços</span>
          </Link>
          {items.map((item) => {
            const Icon = (Icons as unknown as Record<string, Icons.LucideIcon>)[item.icon] ?? Icons.Tag;
            const content = (
              <>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="line-clamp-2 w-16 text-center text-[10px] font-medium leading-tight">{item.name}</span>
              </>
            );
            return item.kind === "product" ? (
              <Link key={item.key} to="/categoria/$slug" params={{ slug: item.slug }} className="flex shrink-0 flex-col items-center gap-1.5">
                {content}
              </Link>
            ) : (
              <Link key={item.key} to="/prestadores" search={{ q: "", cat: item.categoryId, city: "" }} className="flex shrink-0 flex-col items-center gap-1.5">
                {content}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
