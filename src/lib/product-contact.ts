import { isValidWhatsappLink } from "./whatsapp";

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
