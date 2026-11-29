import { useState } from "react";
import { Share2, Copy, MessageCircle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";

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
  const images = [...new Set([imageUrl, ...(imageUrls ?? [])].filter((image): image is string => Boolean(image)))];
  const publicImages = images.filter(isPublicImageUrl);
  const content = text.includes(url) ? text : `${text}\n\n${url}`;
  const missingPhotoLinks = publicImages.filter((image) => !content.includes(image));
  const fallbackContent = missingPhotoLinks.length > 0
    ? `${content}\n\n${publicImages.length === 1 ? "Foto" : "Fotos"}:\n${missingPhotoLinks.join("\n")}`
    : content;
  const share = async () => {
    if (sharing) return;
    if (typeof navigator.share === "function") {
      setSharing(true);
      try {
        if (images.length > 0) {
          const files = (await Promise.all(images.map(fetchShareFile))).filter((file): file is File => file !== null);
          if (files.length > 0 && typeof navigator.canShare === "function" && navigator.canShare({ files })) {
            await navigator.share({ title, text: content, files });
            return;
          }
        }
        await navigator.share({
          title,
          text: fallbackContent.includes(url) ? fallbackContent.replace(url, "").trim() : fallbackContent,
          url,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      } finally {
        setSharing(false);
      }
    }
    setFallback((v) => !v);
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
        <Button asChild variant="ghost" className="w-full justify-start">
          <a href={`https://wa.me/?text=${encodeURIComponent(fallbackContent)}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle />
            WhatsApp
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
