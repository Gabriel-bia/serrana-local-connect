import { useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Heart, Search, ShoppingBag, Store, Wrench, MessageCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import mascot from "@/assets/conecta-ajuda.webp.asset.json";

const steps = [
  { title: "Encontre o que procura", icon: Search, text: "Olá! Eu sou o Conecta, seu guia no Serrana Express. Você pode conhecer produtos, lojas e serviços sem criar uma conta.", tips: ["Use a busca no topo e escreva o nome do que procura.", "Na página Buscar, escolha Produtos, Lojas ou Serviços e use os filtros para refinar os resultados."] },
  { title: "Conheça as lojas e os produtos", icon: Store, text: "Toque em Lojas para conhecer os negócios da cidade. Na página inicial, deslize as faixas para ver mais opções.", tips: ["Abra uma loja para ver seus produtos e as categorias disponíveis.", "Toque na foto ou no nome de um produto para conferir preço e descrição. Quando aparecer A combinar, consulte o vendedor."] },
  { title: "Encontre um serviço", icon: Wrench, text: "Toque em Serviços para conhecer os prestadores e as opções cadastradas.", tips: ["Abra um serviço para conferir a descrição e o valor.", "Conheça o perfil do prestador e converse pelo WhatsApp para combinar disponibilidade e atendimento."] },
  { title: "Guarde seus favoritos", icon: Heart, text: "Gostou de um produto ou serviço? Toque no coração para guardar e encontrar depois em Salvos.", tips: ["Toque novamente no coração para retirar dos salvos.", "Salvos e sacola são temporários: ficam nesta aba durante sua visita, não em uma conta. Ao fechar a aba, você pode perdê-los."] },
  { title: "Monte sua sacola", icon: ShoppingBag, text: "Toque no botão de sacola de um produto para adicionar. Cada toque acrescenta uma unidade.", tips: ["Abra Sacola para ajustar as quantidades ou remover itens. Os produtos ficam separados por loja.", "Você pode informar seu nome, escolher retirada ou entrega e escrever um recado. Tudo é opcional; combine os detalhes com a loja.", "Itens A combinar não entram na soma. Toque em Enviar para a loja no grupo que deseja enviar."] },
  { title: "Converse e envie seu pedido", icon: MessageCircle, text: "O botão de WhatsApp de um produto abre o contato cadastrado para ele. Confira o destinatário antes de enviar a mensagem.", tips: ["Na sacola, confira a prévia e toque em Enviar com as fotos, se seu aparelho oferecer essa opção. Escolha o WhatsApp e o contato correto.", "Se essa opção não aparecer, use Copiar imagem ou Salvar imagem, depois Abrir conversa e cole ou anexe a imagem. Abrir a conversa sozinho não anexa fotos.", "Confirme Sim, já enviei somente depois de enviar. Apenas os itens daquela loja saem da sacola. Preços, pagamento e entrega são combinados diretamente com o vendedor."] },
] as const;

export function VisitorHelp() {
  const { pathname } = useLocation();
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  useEffect(() => setReady(true), []);
  useEffect(() => setOpen(false), [pathname]);
  if (!ready || /^\/(admin|dashboard|auth)(\/|$)/.test(pathname)) return null;
  const step = steps[index];
  if (!step) return null;
  const last = index === steps.length - 1;

  return (
    <Dialog open={open} onOpenChange={(value) => { setOpen(value); if (value) setIndex(0); }}>
      <DialogTrigger asChild>
        <button type="button" aria-label="Ajuda com o Conecta" className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-3 z-40 flex items-center gap-2 rounded-full border-2 border-primary bg-card p-1 pr-3 text-foreground shadow-lg transition-transform hover:scale-105 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:bottom-5 md:right-5">
          <img src={mascot.url} alt="" width={52} height={52} fetchPriority="low" className="h-13 w-13 rounded-full object-cover" />
          <span className="text-xs font-bold">Como usar?</span>
        </button>
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl p-5 sm:p-6">
        <DialogHeader className="pr-6 text-left">
          <div className="mb-2 flex items-center gap-3">
            <img src={mascot.url} alt="Conecta, mascote do Serrana Express" width={64} height={64} className="h-16 w-16 rounded-2xl object-cover" />
            <div><p className="text-xs font-semibold text-primary">SEU GUIA NO SERRANA EXPRESS</p><DialogTitle className="mt-1 text-xl">Como usar o site</DialogTitle></div>
          </div>
          <DialogDescription>Com o Conecta, é fácil descobrir, escolher e conversar.</DialogDescription>
        </DialogHeader>
        <nav aria-label="Passos do guia" className="grid grid-cols-6 gap-2">
          {steps.map((item, position) => (
            <button key={item.title} type="button" aria-label={`Passo ${position + 1}: ${item.title}`} aria-current={index === position ? "step" : undefined} onClick={() => setIndex(position)} className={`grid h-10 place-items-center rounded-lg border text-sm font-bold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${index === position ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted text-muted-foreground hover:bg-accent"}`}>{position + 1}</button>
          ))}
        </nav>
        <section aria-live="polite" aria-atomic="true" className="rounded-xl border border-border bg-muted/40 p-4">
          <p className="mb-3 text-xs font-medium text-muted-foreground">Passo {index + 1} de {steps.length}</p>
          <h2 className="flex items-center gap-2 text-lg font-bold"><step.icon aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />{step.title}</h2>
          <p className="mt-3 text-sm leading-relaxed">{step.text}</p>
          <ul className="mt-4 space-y-3">{step.tips.map((tip) => <li key={tip} className="flex gap-2 text-sm leading-relaxed"><Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-primary" /><span>{tip}</span></li>)}</ul>
        </section>
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={() => setIndex((value) => value - 1)} disabled={index === 0} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-muted disabled:opacity-40"><ArrowLeft className="h-4 w-4" />Anterior</button>
          <button type="button" onClick={() => { if (last) setOpen(false); else setIndex((value) => value + 1); }} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">{last ? "Entendi, vamos lá!" : "Próximo"}{last ? <Check className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}