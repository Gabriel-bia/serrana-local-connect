const PUBLIC_OBJECT_PREFIX = "/storage/v1/object/public/catalog-images/";
const RENDER_IMAGE_PREFIX = "/storage/v1/render/image/public/catalog-images/";

/**
 * Usa a transformação do armazenamento somente para a miniatura exibida.
 * O endereço original continua intacto nos detalhes e no compartilhamento.
 */
export function cardImageUrl(source: string, width = 480, height = 480): string {
  try {
    const url = new URL(source);
    if (
      url.protocol !== "https:" ||
      // Fotos novas são gravadas pelo endereço da Lovable Cloud; ambas aceitam miniaturas.
      !(url.hostname.endsWith(".supabase.co") || url.hostname.endsWith(".lovable.cloud")) ||
      !url.pathname.startsWith(PUBLIC_OBJECT_PREFIX)
    ) {
      return source;
    }

    url.pathname = `${RENDER_IMAGE_PREFIX}${url.pathname.slice(PUBLIC_OBJECT_PREFIX.length)}`;
    url.search = "";
    url.hash = "";
    url.searchParams.set("width", String(width));
    url.searchParams.set("height", String(height));
    url.searchParams.set("resize", "cover");
    url.searchParams.set("quality", "75");
    return url.toString();
  } catch {
    return source;
  }
}
