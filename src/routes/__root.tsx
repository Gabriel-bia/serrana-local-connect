import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useMatches,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { DiscoveryProvider } from "@/components/DiscoveryProvider";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { VisitorHelp } from "@/components/VisitorHelp";
import { CatalogSeedContext, primeCatalog } from "@/lib/store";
import type { CatalogData } from "@/lib/catalog.functions";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Serrana Express" },
      { name: "description", content: "Vitrine digital de produtos, lojas e serviços locais." },
      { name: "author", content: "Serrana Express" },
      { property: "og:title", content: "Serrana Express" },
      { property: "og:description", content: "Vitrine digital de produtos, lojas e serviços locais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      // Abre cedo a conexão com o armazenamento das fotos dos cartões.
      { rel: "preconnect", href: "https://lqrekihvxywxcjczkomv.supabase.co" },
      ...(import.meta.env.VITE_SUPABASE_URL
        ? [{ rel: "preconnect", href: String(import.meta.env.VITE_SUPABASE_URL) }]
        : []),
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // Páginas públicas recebem o catálogo do servidor no próprio HTML.
  const catalogSeed = useMatches({
    select: (matches): CatalogData | null => {
      for (const match of matches) {
        const data = match.loaderData as { catalogSeed?: CatalogData | null } | undefined;
        if (data?.catalogSeed) return data.catalogSeed;
      }
      return null;
    },
  });
  useEffect(() => {
    if (catalogSeed) primeCatalog(catalogSeed);
  }, [catalogSeed]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <CatalogSeedContext.Provider value={catalogSeed}>
        <DiscoveryProvider><Outlet /><MobileBottomNav /><VisitorHelp /></DiscoveryProvider>
      </CatalogSeedContext.Provider>
    </QueryClientProvider>
  );
}
