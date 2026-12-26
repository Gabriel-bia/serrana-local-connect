import { priceLabel } from "./session-bag";

export type OrderImageLine = { name: string; image: string; quantity?: number; unitPrice?: number | null; subtotal?: number | null };
export type OrderImageData = {
  sellerName: string;
  sellerLogo: string;
  lines: OrderImageLine[];
  /** Texto pronto do total; ausente quando é um item só. */
  total?: string;
  /** Usada quando o pedido tem um único item. */
  description?: string;
  customerName?: string;
  fulfillment?: string;
  note?: string;
};

const W = 1080;
const PAD = 48;
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

function load(url: string, bust: boolean): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    // Sem crossOrigin o canvas ficaria bloqueado para exportar a imagem.
    if (!url.startsWith("data:")) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = bust && !url.startsWith("data:") ? `${url}${url.includes("?") ? "&" : "?"}pedido=1` : url;
  });
}
/** Foto original do cadastro; tenta de novo sem cache quando a cópia guardada não permite uso no canvas. */
async function loadImage(url: string): Promise<HTMLImageElement | null> {
  if (!url) return null;
  return (await load(url, false)) ?? (await load(url, true));
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.split(/\n+/)) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= maxWidth || !line) line = next;
      else { out.push(line); line = word; }
    }
    if (line) out.push(line);
  }
  if (out.length > maxLines) {
    const cut = out.slice(0, maxLines);
    cut[maxLines - 1] = `${cut[maxLines - 1]!.replace(/[\s.,;:]+$/, "")}…`;
    return cut;
  }
  return out;
}

function roundedImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, w: number, h: number, radius: number, fit: "cover" | "contain", muted: string) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();
  ctx.fillStyle = muted;
  ctx.fillRect(x, y, w, h);
  if (img) {
    const scale = fit === "cover" ? Math.max(w / img.naturalWidth, h / img.naturalHeight) : Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  ctx.restore();
}

/** Monta no navegador uma única imagem PNG de 1080 px com o pedido, a loja e as fotos. */
export async function renderOrderImage(data: OrderImageData): Promise<{ blob: Blob; dataUrl: string }> {
  const [logo, ...photos] = await Promise.all([loadImage(data.sellerLogo), ...data.lines.map((l) => loadImage(l.image))]);
  const style = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  const colors = {
    primary: token("--primary", "#f97316"),
    onPrimary: token("--primary-foreground", "#ffffff"),
    text: "#1c1917",
    soft: "#57534e",
    muted: "#f5f5f4",
    line: "#e7e5e4",
  };
  const single = data.lines.length === 1;
  const inner = W - PAD * 2;

  const paint = (ctx: CanvasRenderingContext2D, draw: boolean): number => {
    const fill = (color: string, fallback: string) => { ctx.fillStyle = fallback; ctx.fillStyle = color; };
    const text = (value: string, x: number, y: number) => { if (draw) ctx.fillText(value, x, y); };
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    // Cabeçalho: logo e nome da loja ou do prestador.
    const headerH = 208;
    if (draw) {
      fill("#ffffff", "#ffffff");
      ctx.fillRect(0, 0, W, ctx.canvas.height);
      fill(colors.primary, "#f97316");
      ctx.fillRect(0, 0, W, headerH);
      roundedImage(ctx, logo ?? null, PAD, 44, 120, 120, 60, "cover", "#ffffff");
    }
    fill(colors.onPrimary, "#ffffff");
    ctx.font = `700 52px ${FONT}`;
    const nameLines = wrap(ctx, data.sellerName.trim(), inner - 152, 2);
    nameLines.forEach((line, i) => text(line, PAD + 152, 104 - nameLines.length * 31 + i * 62));
    let y = headerH + PAD;

    if (single) {
      const line = data.lines[0]!;
      if (draw) roundedImage(ctx, photos[0] ?? null, PAD, y, inner, 760, 32, "contain", colors.muted);
      y += 760 + 40;
      fill(colors.text, colors.text);
      ctx.font = `700 54px ${FONT}`;
      for (const l of wrap(ctx, line.name, inner, 3)) { text(l, PAD, y); y += 66; }
      y += 8;
      fill(colors.primary, "#f97316");
      ctx.font = `800 60px ${FONT}`;
      text(priceLabel(line.unitPrice), PAD, y);
      y += 84;
      if (data.description?.trim()) {
        fill(colors.soft, colors.soft);
        ctx.font = `400 36px ${FONT}`;
        for (const l of wrap(ctx, data.description.trim(), inner, 10)) { text(l, PAD, y); y += 48; }
        y += 12;
      }
    } else {
      data.lines.forEach((line, i) => {
        const photo = 200;
        if (draw) roundedImage(ctx, photos[i] ?? null, PAD, y, photo, photo, 24, "cover", colors.muted);
        const x = PAD + photo + 32;
        const value = line.subtotal == null ? "A combinar" : priceLabel(line.subtotal);
        fill(colors.text, colors.text);
        ctx.font = `700 40px ${FONT}`;
        let ty = y + 8;
        for (const l of wrap(ctx, line.name, inner - photo - 32, 2)) { text(l, x, ty); ty += 50; }
        fill(colors.soft, colors.soft);
        ctx.font = `400 34px ${FONT}`;
        text(`${line.quantity ?? 1} × ${priceLabel(line.unitPrice)}`, x, ty + 6);
        fill(line.subtotal == null ? colors.soft : colors.text, colors.text);
        ctx.font = `700 40px ${FONT}`;
        text(value, x, y + photo - 52);
        y += photo + 28;
        if (draw && i < data.lines.length - 1) { fill(colors.line, colors.line); ctx.fillRect(PAD, y - 15, inner, 2); }
      });
      y += 8;
      if (draw) { fill(colors.muted, colors.muted); ctx.beginPath(); ctx.roundRect(PAD, y, inner, 128, 24); ctx.fill(); }
      fill(colors.text, colors.text);
      ctx.font = `700 42px ${FONT}`;
      text("Total", PAD + 32, y + 42);
      fill(colors.primary, "#f97316");
      ctx.font = `800 ${(data.total ?? "").length > 16 ? 40 : 56}px ${FONT}`;
      ctx.textAlign = "right";
      text(data.total ?? "", W - PAD - 32, (data.total ?? "").length > 16 ? y + 44 : y + 34);
      ctx.textAlign = "left";
      y += 128 + 36;
    }

    const details = [
      data.customerName?.trim() ? `Cliente: ${data.customerName.trim()}` : "",
      data.fulfillment ?? "",
      data.note?.trim() ? `Recado: ${data.note.trim()}` : "",
    ].filter(Boolean);
    if (details.length > 0) {
      fill(colors.text, colors.text);
      ctx.font = `500 38px ${FONT}`;
      for (const detail of details) {
        for (const l of wrap(ctx, detail, inner, 6)) { text(l, PAD, y); y += 50; }
        y += 10;
      }
      y += 14;
    }

    if (draw) { fill(colors.line, colors.line); ctx.fillRect(PAD, y, inner, 2); }
    y += 28;
    fill(colors.soft, colors.soft);
    ctx.font = `500 30px ${FONT}`;
    text("Pedido feito pelo Serrana Express", PAD, y);
    return y + 30 + PAD;
  };

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = 10;
  const measure = canvas.getContext("2d");
  if (!measure) throw new Error("Canvas indisponível neste aparelho.");
  canvas.height = Math.ceil(paint(measure, false));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível neste aparelho.");
  paint(ctx, true);
  // A prévia usa data URL: a política de segurança do site não permite imagens em endereços blob.
  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => (result ? resolve(result) : reject(new Error("Não foi possível gerar a imagem."))), "image/png");
  });
  return { blob, dataUrl };
}
