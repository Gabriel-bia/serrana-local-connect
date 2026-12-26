import { isValidWhatsappLink, itemContactMessage } from "./whatsapp";

/** Keep the linked store's registered greeting in both photo and direct contact. */
export function productContactMessage(
  product: { id: string; name: string; price?: number | null; image?: string; storeId?: string },
  store?: { id?: string; whatsapp: string },
): string {
  let greeting = "";
  if (store && product.storeId && (!store.id || store.id === product.storeId)) {
    try {
      greeting = new URL(store.whatsapp).searchParams.get("text")?.trim() ?? "";
    } catch {
      // A missing or malformed greeting uses the ordinary contact introduction.
    }
  }
  return itemContactMessage("produto", product, greeting);
}

/**
 * The WhatsApp registered on the product wins; the linked store is only the
 * fallback when the product has no valid contact of its own.
 */
export function productWhatsapp(
  product: { storeId?: string; whatsapp?: string },
  store?: { id?: string; whatsapp: string },
): string {
  const own = product.whatsapp?.trim() ?? "";
  if (isValidWhatsappLink(own)) return own;
  if (product.storeId && (!store || (store.id && store.id !== product.storeId))) return "";
  return store ? store.whatsapp : own;
}
