import type { Product, Store } from "@/data/seed";
import { ProductCard } from "@/components/ProductCard";

type ProductSelection = {
  active: boolean;
  ids: Set<string>;
  toggle: (id: string) => void;
};

export function StoreProductGrid({
  products,
  store,
  selection,
}: {
  products: Product[];
  store: Store;
  selection?: ProductSelection;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" data-store-product-grid>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          store={store}
          compact
          selection={selection ? {
            active: selection.active,
            selected: selection.ids.has(product.id),
            toggle: () => selection.toggle(product.id),
          } : undefined}
        />
      ))}
    </div>
  );
}
