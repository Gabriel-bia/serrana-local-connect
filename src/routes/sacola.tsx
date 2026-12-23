import { createFileRoute, Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export const Route = createFileRoute("/sacola")({
  head: () => ({
    meta: [
      { title: "Sacola — Serrana Express" },
      { name: "description", content: "Organize produtos por loja nesta visita e envie cada pedido pelo WhatsApp." },
      { property: "og:title", content: "Sacola — Serrana Express" },
      { property: "og:description", content: "Sua sacola temporária de produtos locais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SacolaPage,
});

function SacolaPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="container mx-auto flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary"><ShoppingBag className="h-8 w-8" /></span>
        <h1 className="mt-5 text-2xl font-bold">Sua sacola está vazia</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">Escolha produtos nas lojas para montar seu pedido. Os itens ficam somente nesta visita.</p>
        <Link to="/lojas" className="mt-6 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Encontrar lojas</Link>
      </main>
      <Footer />
    </div>
  );
}
