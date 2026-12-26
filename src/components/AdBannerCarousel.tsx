import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ArrowRight, Pause, Play } from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { Banner } from "@/data/seed";
import { isExternalLink } from "@/lib/banners";
import { cardImageUrl } from "@/lib/card-image";

const SLIDE_MS = 600;

export function AdBannerCarousel({ banners, autoplay = true, intervalSeconds = 5, bare = false, heroLayout = false }: {
  banners: Banner[]; autoplay?: boolean; intervalSeconds?: number; bare?: boolean; heroLayout?: boolean;
}) {
  const count = banners.length;
  const loop = count > 1;
  // Cópias nas pontas permitem passar do último para o primeiro sem salto visível.
  const slides = loop ? [banners[count - 1]!, ...banners, banners[0]!] : banners;
  const [pos, setPos] = useState(loop ? 1 : 0);
  const [animate, setAnimate] = useState(false);
  const [drag, setDrag] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState(false);
  const startX = useRef<number | null>(null);
  const moved = useRef(false);

  useEffect(() => { setAnimate(false); setPos(loop ? 1 : 0); }, [count, loop]);

  // Decidido após montar: o servidor não conhece a preferência de movimento do visitante.
  useEffect(() => {
    setPlaying(autoplay && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, [autoplay]);

  useEffect(() => {
    if (!loop || !playing || hover || drag !== 0) return;
    const t = setInterval(() => {
      setAnimate(true);
      setPos((p) => (p >= 1 && p <= count ? p + 1 : p));
    }, intervalSeconds * 1000);
    return () => clearInterval(t);
  }, [loop, playing, hover, drag, count, intervalSeconds]);

  // Ao parar em uma cópia, volta sem animação para o banner real equivalente.
  useEffect(() => {
    if (!loop || (pos >= 1 && pos <= count)) return;
    const t = setTimeout(() => { setAnimate(false); setPos(pos < 1 ? count : 1); }, SLIDE_MS + 60);
    return () => clearTimeout(t);
  }, [pos, loop, count]);

  if (count === 0) return null;
  const index = loop ? (pos - 1 + count) % count : 0;
  const move = (delta: number) => {
    if (!loop || pos < 1 || pos > count) return;
    setAnimate(true);
    setPos(pos + delta);
  };
  const endDrag = () => {
    if (startX.current == null) return;
    startX.current = null;
    const dx = drag;
    setDrag(0);
    setAnimate(true);
    if (Math.abs(dx) > 50) move(dx < 0 ? 1 : -1);
  };

  return (
    <section className={bare ? "" : "container mx-auto px-4 pt-2 pb-4"} aria-label="Anúncios" aria-roledescription="carrossel">
      <div
        className={`relative overflow-hidden rounded-xl bg-muted ${heroLayout ? "aspect-[16/7]" : "aspect-[16/7] sm:aspect-[3/1] lg:aspect-[4/1]"} touch-pan-y select-none`}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => { setHover(false); endDrag(); }}
        onPointerDown={(e) => {
          if (!loop || (e.pointerType === "mouse" && e.button !== 0)) return;
          startX.current = e.clientX;
          moved.current = false;
        }}
        onPointerMove={(e) => {
          if (startX.current == null) return;
          const dx = e.clientX - startX.current;
          if (Math.abs(dx) > 8) moved.current = true;
          if (moved.current) { setAnimate(false); setDrag(dx); }
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(e) => {
          if (moved.current) { e.preventDefault(); e.stopPropagation(); moved.current = false; }
        }}
      >
        <div
          data-testid="banner-track"
          className="flex h-full ease-out"
          style={{
            transform: `translateX(calc(${-pos * 100}% + ${drag}px))`,
            transition: animate ? `transform ${SLIDE_MS}ms ease-out` : "none",
          }}
        >
          {slides.map((b, i) => (
            <div key={`${b.id}-${i}`} className="relative h-full w-full shrink-0" aria-hidden={i !== pos}>
              <Slide banner={b} current={i === pos} eager={i === (loop ? 1 : 0)} />
            </div>
          ))}
        </div>

        {loop && (
          <>
            <button type="button" aria-label="Anúncio anterior" onClick={() => move(-1)} className="absolute left-2 top-1/2 -translate-y-1/2 hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/70 text-foreground backdrop-blur transition hover:bg-background">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" aria-label="Próximo anúncio" onClick={() => move(1)} className="absolute right-2 top-1/2 -translate-y-1/2 hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/70 text-foreground backdrop-blur transition hover:bg-background">
              <ChevronRight className="h-4 w-4" />
            </button>
            {autoplay && (
              <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pausar anúncios" : "Reproduzir anúncios"} className="absolute right-2 top-2 z-30 inline-flex h-7 w-7 items-center justify-center rounded-full bg-background/70 text-foreground backdrop-blur transition hover:bg-background">
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
            )}
            <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-background/50 px-2 py-1 backdrop-blur">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`Ir para anúncio ${i + 1}`}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => { setAnimate(true); setPos(i + 1); }}
                  className={`h-1.5 rounded-full transition-all ${i === index ? "w-4 bg-primary" : "w-1.5 bg-foreground/40"}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function Slide({ banner: b, current, eager }: { banner: Banner; current: boolean; eager: boolean }) {
  const tab = current ? 0 : -1;
  const profile = b.profileKind && b.profileId ? { kind: b.profileKind, id: b.profileId } : null;
  const profileLabel = profile?.kind === "loja" ? "Ver loja" : "Ver perfil";

  if (b.auto && profile) {
    return (
      <Link
        to={profile.kind === "loja" ? "/loja/$id" : "/prestador/$id"}
        params={{ id: profile.id }}
        tabIndex={tab}
        draggable={false}
        aria-label={`${b.title} — ${profileLabel}`}
        className="flex h-full w-full items-center gap-3 bg-linear-to-r from-primary to-primary/75 px-4 pb-5 pt-3 text-primary-foreground sm:gap-6 sm:px-14"
      >
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <div className="flex min-w-0 max-w-full items-center gap-2 sm:gap-3">
            {b.image && <img src={cardImageUrl(b.image, 160, 160)} alt="" draggable={false} loading={eager ? "eager" : "lazy"} decoding="async" className="h-10 w-10 shrink-0 rounded-full bg-background object-cover ring-2 ring-background sm:h-16 sm:w-16" />}
            <p className="line-clamp-2 min-w-0 text-sm font-bold leading-tight sm:text-2xl">{b.title}</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-lg sm:px-4 sm:py-2 sm:text-sm">
            {profileLabel} <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="flex shrink-0 gap-2">
          {(b.photos ?? []).slice(0, 3).map((photo, i) => (
            <img key={photo + i} src={cardImageUrl(photo, 320, 320)} alt="" draggable={false} loading={eager ? "eager" : "lazy"} decoding="async" className={`h-16 w-16 rounded-lg bg-background object-cover shadow-md sm:h-28 sm:w-28 ${i === 2 ? "hidden sm:block" : ""}`} />
          ))}
        </div>
      </Link>
    );
  }

  const img = (
    <img
      src={b.image}
      alt={b.title || "Anúncio"}
      className="h-full w-full object-contain"
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "low"}
      decoding="async"
      draggable={false}
    />
  );
  return (
    <>
      {profile ? (
        <Link to={profile.kind === "loja" ? "/loja/$id" : "/prestador/$id"} params={{ id: profile.id }} tabIndex={tab} draggable={false} className="block h-full w-full">
          {img}
        </Link>
      ) : b.link ? (
        <a
          href={b.link}
          tabIndex={tab}
          draggable={false}
          {...(isExternalLink(b.link) ? { target: "_blank", rel: "noopener noreferrer sponsored" } : {})}
          className="block h-full w-full"
        >
          {img}
        </a>
      ) : img}
      {profile && (
        <span className="pointer-events-none absolute bottom-8 right-3 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-lg sm:bottom-10 sm:px-4 sm:py-2 sm:text-sm">
          {profileLabel} <ArrowRight className="h-3.5 w-3.5" />
        </span>
      )}
    </>
  );
}
