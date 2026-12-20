/** Decode newly selected photos locally: fetching data URLs can be blocked by CSP. */
export function embeddedShareImage(source: string): Blob | null {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.*)$/s.exec(source);
  if (!match) return null;
  const bytes = Uint8Array.from(atob(match[2]), (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: match[1] });
}

async function compatibleJpeg(blob: Blob): Promise<Blob> {
  // Browser APIs are used only after the visitor presses Share.
  const bitmap = await createImageBitmap(blob);
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível preparar a foto.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Foto inválida.")), "image/jpeg", 0.9);
    });
  } finally {
    bitmap.close();
  }
}

/** Share real JPEG/PNG attachments; WebP and other image formats need conversion. */
export async function shareImageFile(blob: Blob, index: number, convert = compatibleJpeg): Promise<File> {
  if (!blob.size || !blob.type.startsWith("image/")) throw new Error("Foto inválida.");
  const compatible = ["image/jpeg", "image/png"].includes(blob.type) ? blob : await convert(blob);
  if (!compatible.size || !["image/jpeg", "image/png"].includes(compatible.type)) throw new Error("Foto incompatível.");
  const extension = compatible.type === "image/png" ? "png" : "jpg";
  return new File([compatible], `produto-${index + 1}.${extension}`, { type: compatible.type });
}

export async function fetchShareFile(imageUrl: string, index: number): Promise<File | null> {
  try {
    const local = embeddedShareImage(imageUrl);
    if (local) return await shareImageFile(local, index);
    const response = await fetch(imageUrl);
    if (!response.ok) return null;
    return await shareImageFile(await response.blob(), index);
  } catch {
    return null;
  }
}