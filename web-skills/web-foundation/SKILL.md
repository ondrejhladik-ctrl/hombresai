---
name: web-foundation
description: >-
  The base every professional hombresai website follows: a hand-coded static multi-page site (no
  framework, no build step), one token-driven css/style.css, vanilla js/main.js, full SEO and
  accessibility, a Web3Forms inquiry form and the deploy files for Cloudflare Pages. Use whenever
  building or extending a client website, landing page or microsite – pair it with web-design-craft,
  a site-type skill (web-restaurant, web-band, …) and web-onesto when the client edits the content.
---

# Website foundation

A site is a small set of real pages, hand-written HTML/CSS/JS that loads fast, reads well, ranks and
works for everyone. It is bespoke, never a template. Follow these rules exactly.

## Golden rules

- **No framework, no build step.** One `.html` file per page, one `css/style.css`, vanilla
  `js/main.js`. No React/Vue/Tailwind/Bootstrap, no jQuery, no npm dependencies for the site itself.
- **Lean page set, no dead links.** Build only the pages the brief asks for, plus the legal and
  utility pages below. Every `href` points at a real page, a real `#anchor` or an external profile
  the client actually gave. No `href="#"`, no invented social accounts, no filler nav items.
- **Real content only.** Use the facts from the brief. Never invent addresses, prices, phone numbers,
  people, reviews, awards or statistics. When a fact is missing, write a clearly marked placeholder in
  square brackets – `[telefon]`, `[otevírací doba]` – so nobody mistakes it for real data.
- **Write in the site's language** (from the brief), natural and specific – no lorem ipsum, no
  generic marketing filler ("We are passionate about…").
- **Accessibility and SEO are not optional** – every page gets the full head and the a11y basics.

## File layout

```
index.html  <page>.html …           one file per page, file names in the site's language
404.html                             friendly, on-brand, links home
<inquiry>.html + <thanks>.html       cs: poptavka.html + odeslano.html · en: contact.html + thank-you.html
<privacy>.html                       cs: ochrana-osobnich-udaju.html · en: privacy.html (GDPR, for the form)
css/style.css                        the only stylesheet, token-driven
js/main.js                           shared behaviour (+ small per-page files only when needed)
img/                                 images – hombresai delivers them as optimized .webp
favicon.svg  site.webmanifest  robots.txt  sitemap.xml  _headers
```

Keep the inquiry page only when the site has a form; a one-page site may put the form in a section
of `index.html` and still needs the thanks page.

## URLs

- Assets: **relative** paths – `css/style.css`, `js/main.js`, `img/hero.webp`.
- Page links: **clean and relative**, without `.html` – `menu`, `kontakt`, `o-nas#tym`; home is `/`.
  Cloudflare Pages serves `menu.html` at `/menu`; the hombresai preview does the same.
- Canonical, `og:url`, sitemap and JSON-LD use absolute URLs on the site's domain (from the brief;
  if there is none yet use `https://example.com` and keep it consistent – hombresai replaces it).

## CSS: the token system

```css
:root{
  --ink:#0b0b0b; --paper:#f3efe6; --line:1px;
  --a:#ff15b2; --b:#00bf0d; --on-a:#000; --on-b:#000;      /* the page colour pair */
  --u:clamp(.6px,.069444vw,1.25px);                          /* fluid unit: calc(N*var(--u)) */
  --pad:clamp(16px,2.4vw,44px); --gap:clamp(12px,1.4vw,24px);
  --ease:cubic-bezier(.65,0,.35,1); --ease-out:cubic-bezier(.16,1,.3,1);
  --font:"Urbanist",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
}
[data-pair="night"]{--a:#3700ff;--b:#c57b00;--on-a:#fff;--on-b:#000}
::selection{background:var(--b);color:var(--on-b)}
:focus-visible{outline:3px solid var(--b);outline-offset:3px}
```

- Size type and space with `calc(N * var(--u))` and `clamp()`; spacing on `--pad`/`--gap`.
- Colours only through tokens – no hex literals scattered in rules. One `data-pair` per page or
  section (`<html data-pair="…">`), mirrored in sections with `.on-dark` / `.on-paper`.
- Mobile first, fluid; check 360 px, 768 px, 1280 px and 1920 px widths. No horizontal scroll.
- Fonts: one or two families via Google Fonts `<link>` with `preconnect`, `display=swap`.
- Respect `prefers-reduced-motion: reduce` – no parallax, no auto-playing motion then.

## The `<head>` of every page

1. `<html lang="cs">` (the site language) `data-pair="…"`, `<meta charset="utf-8">`,
   `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
2. An inline intro script first in `<head>`: add a `js` class to `<html>`, read
   `prefers-reduced-motion`, add `is-entering`, and a ~3 s failsafe that removes it if `main.js`
   never runs – so the page never stays hidden.
3. A unique `<title>` (≤ 60 chars, brand last) and `<meta name="description">` (≤ 155 chars).
4. `<link rel="canonical">`, `<meta name="theme-color">`.
5. Open Graph: `og:type`, `og:site_name`, `og:title`, `og:description`, `og:image` (absolute, the
   hero image), `og:url`, `og:locale`; `twitter:card` = `summary_large_image`.
6. `favicon.svg` (a simple monogram), `site.webmanifest`.
7. JSON-LD `<script type="application/ld+json">` with a `@graph`: `WebSite` + the entity type the
   site-type skill names (Restaurant, MusicGroup, LocalBusiness, Organization, Event, Person …),
   filled only with real facts.
8. `<link rel="stylesheet" href="css/style.css">`, scripts with `defer`.

## Body basics

- First element: a skip link `<a class="skip" href="#obsah">Přeskočit na obsah</a>` (in the site
  language), visible on focus; `<main id="obsah">`.
- Landmarks: `<header>` with the logo (text or inline SVG) and `<nav aria-label="…">`, `<main>`,
  `<footer>`. One `<h1>` per page, headings in order.
- Mobile navigation: a real `<button aria-expanded aria-controls>`; it works with the keyboard, closes
  on Escape and on link click, and locks scrolling while open.
- Images: `<img>` with meaningful `alt` (empty `alt=""` only for pure decoration), `width` and
  `height` attributes, `loading="lazy"` below the fold, `decoding="async"`; the hero image is eager
  with `fetchpriority="high"`.
- Contrast at least 4.5:1 for text, 3:1 for large text and UI. Tap targets ≥ 44 px.
- Footer: contact facts from the brief, the legal page link, © year, nothing invented.

## JS conventions

- `js/main.js`: guard every feature (`if (!el) return`), no globals except one ready flag that
  removes `is-entering`. Small, readable functions.
- Motion: `IntersectionObserver` reveals, `requestAnimationFrame` for scroll effects; everything off
  under reduced motion. Smooth scrolling (e.g. Lenis from a CDN) is optional – never required for
  the page to work.
- No tracking scripts, no cookie banners unless the brief asks for analytics.

## Forms (inquiry → thanks)

```html
<form data-form action="https://api.web3forms.com/submit" method="POST" novalidate>
  <input type="hidden" name="access_key" value="[WEB3FORMS_ACCESS_KEY]">
  <input type="hidden" name="redirect" value="https://example.com/odeslano">
  <input type="checkbox" name="botcheck" hidden tabindex="-1" autocomplete="off">
  …labelled fields, a GDPR consent checkbox linking the privacy page…
</form>
```

- Real `<label for>` on every field, `autocomplete` attributes, inline validation messages with
  `aria-live`; submit with `fetch` and go to the thanks page, the plain POST works without JS.
- Use the access key from the brief; otherwise keep the `[WEB3FORMS_ACCESS_KEY]` placeholder.

## SEO & deploy files

- `sitemap.xml` with every real page (clean URLs), `robots.txt` pointing at it.
- `site.webmanifest` (name, short_name, theme/background colour, the svg icon).
- `_headers` for Cloudflare Pages: `X-Content-Type-Options: nosniff`, `Referrer-Policy:
  strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy` (camera,
  microphone, geolocation off), and a CSP that allows exactly what the pages use: `'self'`, inline
  styles/scripts used by the intro script, Google Fonts, `https://api.web3forms.com` in
  `connect-src` and `form-action`, embeds (YouTube, Spotify, Maps) in `frame-src`, and the Onesto app
  origin in `script-src`/`connect-src`/`img-src` when the site is Onesto-editable.

## Working inside hombresai

- Work only inside the site folder. Keep `img/` files hombresai generated; reference them by their
  real file names and keep their aspect ratios (the brief lists them).
- When changing an existing site, edit the files in place – keep everything that is not part of the
  request, keep `data-edit` keys stable (clients' saved content hangs on them).
- Finish with a short summary of what you built or changed – no code in the summary.

## Checklist before finishing

- [ ] Only real pages; every internal link and asset resolves (clean URLs, relative paths).
- [ ] Every page: full head (title, description, canonical, OG, JSON-LD, favicon, manifest).
- [ ] Tokens everywhere, responsive from 360 px, reduced motion honoured.
- [ ] Skip link, landmarks, one h1, alt texts, labelled form fields, visible focus.
- [ ] No invented facts – missing ones are `[placeholders]`.
- [ ] 404, privacy and thanks pages; sitemap.xml, robots.txt, site.webmanifest, _headers.
