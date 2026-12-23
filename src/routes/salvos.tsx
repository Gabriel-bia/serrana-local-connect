import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export const Route = createFileRoute("/salvos")({
  head: () => ({
    meta: [
      { title: "Salvos — Serrana Express" },
      { name: "description", content: "Veja os produtos e serviços salvos nesta visita ao Serrana Express." },
      { property: "og:title", content: "Salvos — Serrana Express" },
      { property: "og:description", content: "Sua lista temporária de favoritos locais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SalvosPage,
});

function SalvosPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="container mx-auto flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary"><Heart className="h-8 w-8" /></span>
        <h1 className="mt-5 text-2xl font-bold">Seus salvos</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">Nenhum item salvo nesta visita. Explore o catálogo para encontrar produtos e serviços locais.</p>
        <Link to="/produtos" className="mt-6 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Explorar produtos</Link>
      </main>
      <Footer />
    </div>
  );
}
