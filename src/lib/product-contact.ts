/** Linked products never fall back to a copied or unrelated store contact. */
export function productWhatsapp(
  product: { storeId?: string; whatsapp?: string },
  store?: { id?: string; whatsapp: string },
): string {
  if (product.storeId && (!store || (store.id && store.id !== product.storeId))) return "";
  return store ? store.whatsapp : product.whatsapp ?? "";
}