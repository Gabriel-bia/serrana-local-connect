 # Architecture rules

- Keep WhatsApp URL and item-message logic in browser-safe helpers; product contact messages combine the linked store's registered greeting with the selected item and price, while general contacts preserve saved text and services use their item message.
- Reuse ShareButton for product photos: native file sharing carries the product link in text, while direct WhatsApp contact and unsupported devices use a public HTTPS photo link because WhatsApp deep links cannot attach files.

- Store WhatsApp changes synchronize linked product contacts in a database trigger under existing RLS; public product actions open the contact saved on the product and fall back to its linked store only when the product has none, so the button always matches the administrative record.
- Public catalog routes use the shared catalog-seed loader so cards arrive in the server HTML; the root exposes the seed through context and primes the browser store, which then answers later navigations from memory.

- Administrative search filters the existing database-backed live catalog with shared accent-insensitive matching; reload on administrative entry to include admin-only inactive rows.
- Product activation is persisted independently of featured status; public views exclude inactive products and existing admin RLS retains read/edit access.
- Scope administrative scrolling to the dashboard content wrapper so listings and editors have viewport-bounded vertical scroll without changing public pages.

- Keep public navigation and product ordering in a root-mounted discovery provider; one browser document defines an ordering session and a full reload creates a new seed without SSR randomness.
- Reuse public sharing helpers for stores and providers; always share the canonical published origin, never the preview origin.
- Group active provider services by the provider's first profile category on home and provider profiles; service forms and writes use that category so they cannot diverge from the profile, while providers without one retain the saved service category and uncategorized services stay separate.
- Resolve profile sharing images through one browser-safe helper, preferring the store logo or provider photo over cover images so every profile-sharing entry uses the same identity.
- Keep prepared share files in the button's local ref; if fetching expires user activation, request a fresh tap before native file sharing, and never silently replace requested images with text-only shares.
- Keep product selection local to each store page and pass optional selection controls through the shared product card and its grid or carousel wrappers; no catalog writes or authentication changes are required.
- Serve storage-derived thumbnails in public cards and administrative listings through the shared card-image helper; keep original image URLs for detail views and sharing, and initialize the browser catalog store only when a screen subscribes to it.
- Render the home hero before the catalog and stream the deferred loader result through an Await boundary so database latency does not block the LCP image.
- Keep the visit's bag and saved items in one sessionStorage-backed external store with pure rules in a sibling module; never persist them to the database or localStorage.
- Render order images on a canvas from original catalog photos loaded with crossOrigin and preview them as data URLs, because the site CSP blocks blob image sources; call navigator.share directly in the tap handler.
- Derive automatic profile banners at render time from the "banner featured" flag instead of storing banner rows; one carousel serves home and store placements with clone slides for seamless looping.
