import { useRef, useState } from "react";
import { Share2, Copy, MessageCircle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { hasAllShareImages, imageSharePayload } from "@/lib/share-payload";

async function fetchShareFile(imageUrl: string, index: number): Promise<File | null> {
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.type.startsWith("image/")) return null;
    const extension = blob.type.split("/")[1]?.split(";")[0] || "jpg";
    return new File([blob], `produto-${index + 1}.${extension}`, { type: blob.type });
  } catch {
    return null;
  }
}

function isPublicImageUrl(imageUrl: string) {
  try {
    return new URL(imageUrl).protocol === "https:";
  } catch {
    return false;
  }
}

export function ShareButton({
  title,
  text,
  url,
  label = "Compartilhar",
  imageUrl,
  imageUrls,
  variant = "default",
  onClick,
}: {
  title: string;
  text: string;
  url: string;
  label?: string;
  /** Foto enviada junto ao link quando o compartilhamento nativo aceita arquivos. */
  imageUrl?: string;
  /** Fotos principais de uma seleção; todas são anexadas quando o aparelho permite. */
  imageUrls?: string[];
  /** "icon" renderiza só o ícone, para uso dentro de cards. */
  variant?: "default" | "icon";
  onClick?: (e: React.MouseEvent) => void;
}) {
  const [fallback, setFallback] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const [notice, setNotice] = useState("");
  const prepared = useRef<{ key: string; files: File[] } | null>(null);
  const images = [...new Set([imageUrl, ...(imageUrls ?? [])].filter((image): image is string => Boolean(image)))];
  const publicImages = images.filter(isPublicImageUrl);
  const imagesKey = JSON.stringify(images);
  const content = text.includes(url) ? text : `${text}\n\n${url}`;
  const missingPhotoLinks = publicImages.filter((image) => !content.includes(image));
  const fallbackContent = missingPhotoLinks.length > 0
    ? `${content}\n\n${publicImages.length === 1 ? "Foto" : "Fotos"}:\n${missingPhotoLinks.join("\n")}`
    : content;
  const share = async () => {
    if (sharing) return;
    setNotice("");
    if (typeof navigator.share === "function") {
      setSharing(true);
      try {
        if (images.length > 0) {
          const cached = prepared.current;
          const files = cached?.key === imagesKey ? cached.files : (await Promise.all(images.map(fetchShareFile))).filter((file): file is File => file !== null);
          prepared.current = hasAllShareImages(files, images.length) ? { key: imagesKey, files } : null;
          if (hasAllShareImages(files, images.length) && typeof navigator.canShare === "function" && navigator.canShare({ files })) {
            // Fetching can consume the phone's transient user activation. A fresh
            // tap shares the already prepared files without any network await.
            setImageReady(true);
            if (navigator.userActivation && !navigator.userActivation.isActive) {
              setNotice("A imagem está pronta. Toque abaixo para enviar a imagem junto com o link.");
              setFallback(true);
              return;
            }
            await navigator.share(imageSharePayload(title, content, url, files));
            setFallback(false);
            return;
          }
          setImageReady(false);
          setNotice(files.length !== images.length
            ? "Não foi possível preparar todas as imagens. Tente novamente."
            : "Este navegador não permite anexar imagens. As opções abaixo enviam somente links.");
          setFallback(true);
          return;
        }
        await navigator.share({
          title,
          text: fallbackContent.includes(url) ? fallbackContent.replace(url, "").trim() : fallbackContent,
          url,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setNotice(images.length > 0
          ? "O envio da imagem não foi concluído. Toque abaixo para tentar novamente."
          : "Não foi possível abrir o compartilhamento. Use uma opção abaixo.");
      } finally {
        setSharing(false);
      }
    }
    if (typeof navigator.share !== "function" && images.length > 0) {
      setImageReady(false);
      setNotice("Este navegador não oferece envio de imagens. As opções abaixo enviam somente links.");
    }
    setFallback(true);
  };
  const trigger =
    variant === "icon" ? (
      <button
        type="button"
        disabled={sharing}
        onClick={(e) => {
          onClick?.(e);
          if (!e.defaultPrevented) void share();
        }}
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm transition hover:text-foreground disabled:opacity-60"
        aria-label={label}
        aria-expanded={fallback}
        aria-busy={sharing}
      >
        <Share2 className="h-4 w-4" />
      </button>
    ) : (
      <Button variant="outline" onClick={share} disabled={sharing} className="min-h-10 max-w-full" aria-expanded={fallback} aria-busy={sharing}>
        <Share2 />
        {sharing ? "Preparando fotos…" : label}
      </Button>
    );
  return (
    <Popover open={fallback} onOpenChange={setFallback}>
      <PopoverAnchor asChild>{trigger}</PopoverAnchor>
      <PopoverContent side="top" align="end" collisionPadding={16} className="w-64 max-w-[calc(100vw-2rem)] p-3 shadow-[var(--shadow-card)]">
        {notice && <p role="status" className="mb-2 text-xs text-muted-foreground">{notice}</p>}
        {images.length > 0 && (
          <Button variant="outline" className="mb-2 w-full" disabled={sharing} onClick={() => void share()}>
            <Share2 />
            {sharing ? "Preparando fotos…" : imageReady && prepared.current?.key === imagesKey ? "Enviar imagem e link" : "Tentar enviar imagem"}
          </Button>
        )}
        <Button asChild variant="ghost" className="w-full justify-start">
          <a href={`https://wa.me/?text=${encodeURIComponent(fallbackContent)}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle />
            {images.length > 0 ? "WhatsApp (somente links)" : "WhatsApp"}
          </a>
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(fallbackContent);
              setCopied(true);
            } catch {
              setManualCopy(true);
            }
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? "Copiado" : "Copiar"}
        </Button>
        {manualCopy && (
          <textarea
            readOnly
            aria-label="Texto para compartilhar"
            value={fallbackContent}
            onFocus={(e) => e.currentTarget.select()}
            className="mt-2 w-full rounded-md border border-input bg-background p-2 text-xs"
          />
        )}
      </PopoverContent>
    </Popover>
  );
}
