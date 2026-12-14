import type { Provider, ProviderService } from "@/data/seed";
import { ServiceOfferCard } from "@/components/ServiceOfferCard";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";

export function ServiceCarousel({ services, providerById }: { services: ProviderService[]; providerById: Record<string, Provider> }) {
  return (
    <Carousel opts={{ align: "start", dragFree: true }} aria-label="Serviços oferecidos">
      <CarouselContent className="-ml-3 py-1">
        {services.map((service) => (
          <CarouselItem key={service.id} className="basis-[46%] pl-3 sm:basis-[31%] md:basis-[23%] lg:basis-[19%] xl:basis-[16%]">
            <ServiceOfferCard service={service} provider={providerById[service.providerId]} />
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious aria-label="Serviços anteriores" className="left-0 z-10 hidden md:inline-flex" />
      <CarouselNext aria-label="Próximos serviços" className="right-0 z-10 hidden md:inline-flex" />
    </Carousel>
  );
}