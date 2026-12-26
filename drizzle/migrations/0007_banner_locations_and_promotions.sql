ALTER TABLE public.banners ADD COLUMN placement text NOT NULL DEFAULT 'inicio', ADD COLUMN display_store_id text REFERENCES public.stores(id), ADD COLUMN autoplay boolean NOT NULL DEFAULT true, ADD COLUMN interval_seconds integer NOT NULL DEFAULT 5;
CREATE INDEX banners_display_store_id_idx ON public.banners(display_store_id);
ALTER TABLE public.stores ADD COLUMN banner_featured boolean NOT NULL DEFAULT false;
ALTER TABLE public.providers ADD COLUMN banner_featured boolean NOT NULL DEFAULT false;