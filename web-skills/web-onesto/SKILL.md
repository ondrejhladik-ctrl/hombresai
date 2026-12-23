---
name: web-onesto
description: >-
  Makes a hombresai website editable from the Onesto editor (onestoapp): the connect script, the
  data-edit attributes, field types, key naming, limits and what to mark. Use whenever the client
  will edit texts, images, links, galleries or lists themselves ("napojit na Onesto", "ať si to
  klient upraví", "editable content", "CMS").
---

# Onesto-editable website

Onesto lets the client change their own texts, pictures, links, galleries and repeated lists. The site
stays a normal static site – Onesto only reads saved values into marked elements at runtime. Your job:
**mark what may change, ship real default content, keep keys stable.** hombresai adds the connect
script and exports the page schemas itself – do not invent keys for it.

Source of truth: onestoapp `public/onesto.js` and `src/lib/onesto-schema.ts`.

## The connect script

hombresai inserts it before `</body>` on every page when the site is connected:

```html
<script src="https://<ONESTO-APP-ORIGIN>/onesto.js" data-site="<WEBSITE-PUBLIC-KEY>" defer></script>
```

If you write pages by hand, keep that line exactly once per page. Without a valid key the page just
shows its own HTML.

## Attributes

| Attribute | Meaning |
| --- | --- |
| `data-edit="<key>"` | the element is editable – its **text** by default |
| `data-edit-type="rich\|image\|link\|gallery\|list"` | a non-text field |
| `data-edit-label="Nadpis úvodu"` | the name the client sees in the editor – always add it, in the site language |
| `<meta name="onesto-page" content="Hlavní stránka">` | the page's name in the editor |

### Field types

- **text** – `<h1 data-edit="hero.title" data-edit-label="Hlavní nadpis">Výchozí nadpis</h1>`
  Put `data-edit` on the element whose whole text changes – not on a parent with mixed markup.
- **rich** – formatted text, allowed tags only `p br strong b em i u s ul ol li h2 h3 h4 blockquote a`:
  `<div data-edit="about.body" data-edit-type="rich" data-edit-label="O nás – text"><p>…</p></div>`
- **image** – on the `<img>` itself (or an element containing exactly one img):
  `<img data-edit="hero.photo" data-edit-type="image" data-edit-label="Úvodní fotka" src="img/hero.webp" alt="…" width="1600" height="900">`
  A `<picture>`'s `<source>`s are dropped when the client swaps the image – prefer a plain `<img>`.
- **link** – an `<a>`; its href and its text. Use a root-relative or absolute href so the editor
  accepts it: `<a data-edit="hero.cta" data-edit-type="link" data-edit-label="Tlačítko v úvodu" href="/kontakt"><span>Rezervovat stůl</span></a>`
  (the innermost single child holds the text).
- **gallery** – a container whose **first child is the pattern** repeated per image:
  ```html
  <div class="gallery" data-edit="gallery.home" data-edit-type="gallery" data-edit-label="Galerie">
    <figure data-edit-item><img src="img/gallery-1.webp" alt="…" width="1200" height="800" loading="lazy"></figure>
    <figure data-edit-item><img src="img/gallery-2.webp" alt="…" width="1200" height="800" loading="lazy"></figure>
  </div>
  ```
- **list** – repeated items (menu dishes, concerts, services, team, news). First child is the
  pattern; mark each editable part with `data-edit-field="<name>"` (+ `data-edit-type`; parts may be
  text, rich, image, link or **date**). `<img>`→image, `<a>`→link, `<time>`→date are inferred.
  ```html
  <ul class="shows" data-edit="shows" data-edit-type="list" data-edit-label="Koncerty">
    <li data-edit-item>
      <time data-edit-field="date" data-edit-type="date" datetime="2026-03-14">14. března 2026</time>
      <h3 data-edit-field="city">Praha</h3>
      <p data-edit-field="venue">Lucerna Music Bar</p>
      <a data-edit-field="tickets" href="https://…">Vstupenky</a>
    </li>
  </ul>
  ```
  Every item in a list must have the same parts as the first one. Styling must not depend on the
  number of items (the client adds and removes them).

## Keys, names, limits

- Keys (`data-edit`): `^[a-z0-9][a-z0-9_.-]{0,79}$` – lowercase ASCII, digits, `.`, `_`, `-`.
  Dotted by page/section: `home.hero.title`, `menu.list`, `footer.phone`.
- **A key is shared by all pages** – the same key on two pages is ONE value. Reuse it on purpose for
  things that are the same everywhere (`footer.phone`, `footer.address`, `site.instagram`), make it
  unique everywhere else (prefix with the page).
- Field names (`data-edit-field`): `^[a-z0-9][a-z0-9_-]{0,39}$`, at most 12 per list item.
- Limits: 60 pages · 200 fields per page · text ≤ 2 000 chars · rich ≤ 20 000 · label ≤ 80 ·
  alt ≤ 200 · URL ≤ 500 · gallery ≤ 120 images · list ≤ 100 items · image ≤ 15 MB.
- Never nest one `data-edit` inside another (except parts inside a list item, which use
  `data-edit-field`).

## What to mark

Mark content the client will realistically change: hero texts and photo, intro and about texts,
service/menu/show/team/news lists, galleries, contact facts (phone, e-mail, address, hours), the
main call-to-action links, social links.

Do not mark: navigation structure, legal texts, form markup, prices tied to logic, structured data
(JSON-LD), anything inside `<head>`, decorative elements.

## Defaults and behaviour

- The HTML content is the default and the editor's starting value – always write the real, final
  content, never "Lorem ipsum" or "Text here".
- Marked elements are hidden up to 1.5 s until values load: avoid marking huge above-the-fold
  blocks you could split; keep layout stable (set image `width`/`height`).
- Scripts that read marked content (sliders, counters) should re-run on the `onesto:applied` event.

## Checklist

- [ ] Every client-changeable text, image, link, list and gallery has `data-edit` + type + label.
- [ ] Keys valid, unique unless intentionally shared, no nesting.
- [ ] Lists: identical parts in every item, `data-edit-field` names valid, layout works for 1–100 items.
- [ ] Real default content everywhere; image `alt` texts written.
- [ ] `<meta name="onesto-page">` with a human page name on each page.
