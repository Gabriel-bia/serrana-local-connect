import { createFileRoute, notFound } from "@tanstack/react-router";
import { Instagram, Facebook, MapPin, Clock, Phone } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { ServiceCarousel } from "@/components/ServiceCarousel";
import { groupProviderServices } from "@/lib/service-discovery";
import { WorkCard } from "@/components/WorkCard";
import { useData, useDataReady, loadCatalogSeed } from "@/lib/store";
import { BackButton } from "@/components/BackButton";
import { ShareButton } from "@/components/ShareButton";
import { profileShareImage, providerShareMessage, publicProfileUrl } from "@/lib/discovery";

export const Route = createFileRoute("/prestador/$id")({
  head: ({ params }) => ({ meta: [
    { title: `Prestador ${params.id} — Serrana Express` },
    { name: "description", content: "Conheça os serviços e trabalhos deste profissional na Serrana Express." },
    { property: "og:title", content: `Prestador ${params.id} — Serrana Express` },
    { property: "og:description", content: "Confira os serviços e fale diretamente com este profissional." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: loadCatalogSeed,
  component: PrestadorPage,
  notFoundComponent: () => (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-lg font-semibold">Prestador não encontrado</p>
      <BackButton fallback="/prestadores" />
    </div>
  ),
});


function PrestadorPage() {
  const { id } = Route.useParams();
  const ready = useDataReady();
  const { providers, providerServices, providerWorks, serviceCategories } = useData();
  if (!ready) {
    return (
      <div className="min-h-screen grid place-items-center text-muted-foreground">
        Carregando prestador…
      </div>
    );
  }
  const provider = providers.find((p) => p.id === id);
  if (!provider || provider.blocked) throw notFound();


  const services = providerServices.filter((s) => s.providerId === provider.id && s.active);
  const serviceSections = groupProviderServices(services, serviceCategories, [provider]);
  const works = providerWorks
    .filter((w) => w.providerId === provider.id)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const categoryById = Object.fromEntries(serviceCategories.map((c) => [c.id, c]));

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <div className="relative h-48 md:h-64 overflow-hidden bg-muted">
          <img src={provider.cover} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-background/90 to-transparent" />
          <BackButton fallback="/prestadores" className="absolute top-4 left-4" />
        </div>
        <div className="container mx-auto px-4 -mt-16 relative">
          <div className="flex flex-col md:flex-row gap-6 items-start rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
            <img
              src={provider.photo}
              alt={provider.name}
              className="h-24 w-24 rounded-xl object-cover ring-4 ring-background"
            />
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-bold">{provider.name}</h1>
              <div className="mt-2 flex flex-wrap gap-1">
                {provider.categoryIds.map((cid) => (
                  <span
                    key={cid}
                    className="rounded-full border border-primary/30 px-2 py-0.5 text-[10px] font-semibold text-primary"
                  >
                    {categoryById[cid]?.name ?? cid}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-muted-foreground">{provider.description}</p>
              <div className="mt-3 flex flex-wrap gap-4 text-sm">
                {provider.city && (
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <MapPin className="h-4 w-4" /> {provider.city}
                    {provider.serviceArea ? ` · ${provider.serviceArea}` : ""}
                  </span>
                )}
                {provider.schedule && (
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-4 w-4" /> {provider.schedule}
                  </span>
                )}
                {provider.instagram && (
                  <a
                    href={`https://instagram.com/${provider.instagram}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <Instagram className="h-4 w-4" /> @{provider.instagram}
                  </a>
                )}
                {provider.facebook && (
                  <a
                    href={`https://facebook.com/${provider.facebook}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <Facebook className="h-4 w-4" /> {provider.facebook}
                  </a>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 md:flex-col md:gap-2 md:w-auto w-full">
              <WhatsAppButton
                link={provider.whatsapp}
                storeId={provider.id}
                storeName={provider.name}
                message={`Olá, vim pelo app Serrana Express! Encontrei você, ${provider.name}.`}
                label="WhatsApp"
                className="!py-2.5"
              />
              {provider.phone && (
                <a
                  href={`tel:${provider.phone.replace(/[^+\d]/g, "")}`}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow-[var(--shadow-card)] transition hover:opacity-90"
                >
                  <Phone className="h-5 w-5" /> Ligar
                </a>
              )}
              <ShareButton title={provider.name} text={providerShareMessage(provider)} url={publicProfileUrl("prestador", provider.id)} imageUrl={profileShareImage(provider)} />
            </div>
          </div>

          <section className="mt-10">
            <h2 className="text-2xl font-bold mb-4">Serviços oferecidos</h2>
            {services.length === 0 ? (
              <div className="rounded-xl border border-dashed p-12 text-center text-muted-foreground">
                Este prestador ainda não cadastrou serviços.
              </div>
            ) : (
              <div className="space-y-8">
                {serviceSections.map(({ category, services: items }) => (
                  <section key={category.id} aria-label={`Serviços — ${category.name}`}>
                    <h3 className="mb-3 text-xl font-bold">{category.name}</h3>
                    <ServiceCarousel services={items} providerById={{ [provider.id]: provider }} />
                  </section>
                ))}
              </div>
            )}
          </section>

          <section className="mt-10 pb-10">
            <h2 className="text-2xl font-bold mb-4">Trabalhos realizados</h2>
            {works.length === 0 ? (
              <div className="rounded-xl border border-dashed p-12 text-center text-muted-foreground">
                Nenhum trabalho publicado ainda.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {works.map((w) => (
                  <WorkCard key={w.id} work={w} />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
