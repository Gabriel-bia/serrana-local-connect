import { Link, useLocation } from "@tanstack/react-router";
import { BackButton } from "@/components/BackButton";
import { Search, Menu, X } from "lucide-react";
import { useState } from "react";

export function Header() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const { pathname } = useLocation();
  const showBack = ["/produtos", "/lojas", "/prestadores", "/categorias", "/busca", "/auth", "/salvos", "/sacola"].includes(pathname);

  const searchForm = (mobile: boolean) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        window.location.href = `/busca?${new URLSearchParams({ q }).toString()}`;
      }}
      className={mobile ? "px-4 pb-3 md:hidden" : "hidden md:flex flex-1 max-w-xl mx-4"}
      role="search"
    >
      <div className="relative w-full">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={mobile ? "O que você procura?" : "Buscar produtos, lojas ou categorias..."}
          aria-label="Buscar no Serrana Express"
          className="w-full rounded-full border border-white/40 bg-white pl-10 pr-4 py-2.5 text-sm text-foreground shadow-sm placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-white"
        />
      </div>
    </form>
  );

  return (
    <header className="sticky top-0 z-40 bg-primary text-primary-foreground shadow-sm">
      <div className="container mx-auto flex h-14 items-center gap-3 px-4">
        {showBack && <BackButton className="border-white/50 bg-white/10 text-primary-foreground hover:bg-white/20 hover:text-primary-foreground" />}
        <Link to="/" className="flex min-w-0 items-center gap-2 font-bold text-lg">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
            SE
          </span>
          <span className="hidden sm:inline">Serrana Express</span>
        </Link>

        {searchForm(false)}

        <button
          onClick={() => setOpen((v) => !v)}
          className="md:hidden ml-auto inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md hover:bg-white/10"
          aria-label="Menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <nav className="container mx-auto hidden items-center gap-1 px-4 pb-2 text-sm md:flex" aria-label="Navegação principal">
        <Link to="/" className="px-3 py-2 rounded-md hover:bg-white/10">Início</Link>
        <Link to="/lojas" className="px-3 py-2 rounded-md hover:bg-white/10">Lojas</Link>
        <Link to="/produtos" className="px-3 py-2 rounded-md hover:bg-white/10">Produtos</Link>
        <Link to="/categorias" className="px-3 py-2 rounded-md hover:bg-white/10">Categorias</Link>
        <Link to="/prestadores" className="px-3 py-2 rounded-md hover:bg-white/10">Prestadores</Link>
        <Link to="/salvos" className="px-3 py-2 rounded-md hover:bg-white/10">Salvos</Link>
        <Link to="/sacola" className="px-3 py-2 rounded-md hover:bg-white/10">Sacola</Link>
      </nav>

      {searchForm(true)}

      {open && (
        <div className="md:hidden border-t border-white/20 bg-primary px-4 py-3">
          <nav className="flex flex-col" aria-label="Menu móvel">
            <Link to="/" className="py-2" onClick={() => setOpen(false)}>Início</Link>
            <Link to="/lojas" className="py-2" onClick={() => setOpen(false)}>Lojas</Link>
            <Link to="/produtos" className="py-2" onClick={() => setOpen(false)}>Produtos</Link>
            <Link to="/categorias" className="py-2" onClick={() => setOpen(false)}>Categoria Produtos</Link>
            <Link to="/prestadores" className="py-2" onClick={() => setOpen(false)}>Prestadores</Link>
          </nav>
        </div>
      )}
    </header>
  );
}
