import type { Store } from "@/data/seed";
import { StoreCard } from "@/components/StoreCard";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";

export function StoreCarousel({ stores }: { stores: Store[] }) {
  return (
    <Carousel opts={{ align: "start", dragFree: true }} aria-label="Lojas cadastradas">
      <CarouselContent className="-ml-3 py-1">
        {stores.map((store) => (
          <CarouselItem key={store.id} className="basis-[134px] pl-3 sm:basis-[31%] md:basis-[23%] lg:basis-[19%] xl:basis-[16%]">
            <StoreCard store={store} compact />
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious aria-label="Lojas anteriores" className="left-0 z-10 hidden md:inline-flex" />
      <CarouselNext aria-label="Próximas lojas" className="right-0 z-10 hidden md:inline-flex" />
    </Carousel>
  );
}