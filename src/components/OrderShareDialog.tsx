import { useEffect, useState } from "react";
import { Copy, Download, Loader2, MessageCircle, Send } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { renderOrderImage, type OrderImageData } from "@/lib/order-image";
import { buildWhatsappLink, whatsappPhone } from "@/lib/whatsapp";
import { logWhatsappClick } from "@/lib/whatsapp-clicks";

export type OrderShare = {
  image: OrderImageData;
  /** Texto organizado enviado junto com a imagem. */
  text: string;
  contactId: string;
  contactName: string;
  whatsapp: string;
};

const FILE_NAME = "pedido-serrana-express.png";
const primaryButton = "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50";
const outlineButton = "inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm font-semibold transition hover:bg-muted disabled:opacity-50";
const whatsappButton = "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-whatsapp)] px-4 py-3 text-sm font-semibold text-[var(--color-whatsapp-foreground)] transition hover:opacity-90";

/** Prévia do pedido em imagem; o envio só é liberado quando a imagem está pronta. */
export function OrderShareDialog({ order, onClose, onSent }: {
  order: OrderShare | null;
  onClose: () => void;
  /** Quando informado, pergunta se a mensagem foi enviada antes de concluir. */
  onSent?: () => void;
}) {
  const [status, setStatus] = useState<"preparing" | "ready" | "error">("preparing");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [canShareFile, setCanShareFile] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState("");

  // A página recria o objeto a cada renderização; a imagem só é refeita quando o conteúdo muda.
  const orderKey = order ? JSON.stringify(order) : "";
  useEffect(() => {
    if (!order) return;
    let cancelled = false;
    setStatus("preparing");
    setFile(null);
    setPreview("");
    setConfirming(false);
    setNotice("");
    renderOrderImage(order.image)
      .then(({ blob, dataUrl }) => {
        if (cancelled) return;
        const next = new File([blob], FILE_NAME, { type: "image/png" });
        setCanShareFile(typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [next] }));
        setFile(next);
        setPreview(dataUrl);
        setStatus("ready");
      })
      .catch(() => { if (!cancelled) setStatus("error"); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderKey]);

  if (!order) return null;
  const ready = status === "ready" && file != null;
  const phone = whatsappPhone(order.whatsapp);
  const afterSend = () => { if (onSent) setConfirming(true); };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[92dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{confirming ? "A mensagem foi enviada?" : "Enviar com as fotos"}</DialogTitle>
          <DialogDescription>
            {confirming
              ? `Se você já enviou o pedido para ${order.contactName.trim()}, retiramos esses itens da sua sacola.`
              : "Confira a imagem do pedido antes de enviar."}
          </DialogDescription>
        </DialogHeader>

        {confirming ? (
          <div className="grid gap-2">
            <button type="button" className={primaryButton} onClick={() => { onSent?.(); onClose(); }}>Sim, já enviei</button>
            <button type="button" className={outlineButton} onClick={() => setConfirming(false)}>Ainda não</button>
          </div>
        ) : (
          <div className="grid gap-3">
            <div className="grid min-h-40 place-items-center overflow-hidden rounded-xl border border-border bg-muted">
              {status === "preparing" && <p role="status" className="inline-flex items-center gap-2 p-6 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> Preparando a imagem…</p>}
              {status === "error" && <p role="alert" className="p-6 text-center text-sm text-destructive">Não foi possível montar a imagem neste aparelho. Você ainda pode abrir a conversa com o texto do pedido.</p>}
              {ready && <img src={preview} alt={`Prévia do pedido para ${order.contactName.trim()}`} className="max-h-[46dvh] w-full object-contain" />}
            </div>

            <p className="text-sm"><span className="font-semibold">{order.contactName.trim()}</span>{phone && <span className="text-muted-foreground"> · {phone}</span>}</p>

            {canShareFile ? (
              <button
                type="button"
                className={primaryButton}
                disabled={!ready}
                onClick={() => {
                  if (!file) return;
                  // Chamado direto no toque: o navegador só permite compartilhar arquivo assim.
                  navigator.share({ files: [file], text: order.text }).then(afterSend).catch((error: unknown) => {
                    if (error instanceof DOMException && error.name === "AbortError") return;
                    setCanShareFile(false);
                    setNotice("Este aparelho não concluiu o envio do arquivo. Copie ou salve a imagem e abra a conversa.");
                  });
                }}
              >
                <Send className="h-4 w-4" /> Enviar com as fotos
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className={outlineButton}
                  disabled={!ready}
                  onClick={() => {
                    if (!file) return;
                    if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) { setNotice("Este aparelho não copia imagens. Use Salvar imagem."); return; }
                    navigator.clipboard.write([new ClipboardItem({ "image/png": file })])
                      .then(() => setNotice("Imagem copiada. Abra a conversa e cole a imagem."))
                      .catch(() => setNotice("Não foi possível copiar. Use Salvar imagem."));
                  }}
                >
                  <Copy className="h-4 w-4" /> Copiar imagem
                </button>
                {ready ? (
                  <a className={outlineButton} href={preview} download={FILE_NAME} onClick={() => setNotice("Imagem salva. Abra a conversa e anexe a imagem.")}><Download className="h-4 w-4" /> Salvar imagem</a>
                ) : (
                  <button type="button" className={outlineButton} disabled><Download className="h-4 w-4" /> Salvar imagem</button>
                )}
              </div>
            )}

            {notice && <p role="status" className="text-xs text-muted-foreground">{notice}</p>}

            {status === "preparing" ? (
              <button type="button" className={`${whatsappButton} opacity-50`} disabled><MessageCircle className="h-4 w-4" /> Abrir conversa</button>
            ) : (
              <a
                className={whatsappButton}
                href={buildWhatsappLink(order.whatsapp, order.text, true)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => { logWhatsappClick({ storeId: order.contactId, storeName: order.contactName }); afterSend(); }}
              >
                <MessageCircle className="h-4 w-4" /> Abrir conversa
              </a>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
