---
name: web-restaurant
description: >-
  Website for a restaurant, café, bistro, bar, wine bar or bakery: appetite-first photography, a
  readable menu, opening hours, location and reservations. Use with web-foundation, web-design-craft
  and (for client editing) web-onesto.
label: Restaurant & café
pages: index:Home, menu:Menu, about:Story, contact:Visit & book
schema: Restaurant
---

# Restaurant & café website

Visitors come with three questions: *Is it open? What's on the menu? How do I book or get there?*
Answer all three from the homepage within one scroll, then seduce with food and atmosphere.

## Page map

- **Home** – hero with the place's character (atmosphere photo, name, one line of promise, buttons
  "Rezervovat" + "Menu"); today's hours and address as a compact strip right under the hero;
  signature dishes (3–4 with short appetising descriptions); the story teaser; gallery; reviews only
  if the brief provides real quotes; map/visit block.
- **Menu** – sections (Starters, Mains, Desserts, Drinks… in the site language) as editable lists:
  dish name, short description, price, allergen numbers/dietary tags (V, VG, GF) when given.
  Prices with the right currency format (`245 Kč`). A note on allergens. Printable (`@media print`).
- **Story** – the people, the cooking philosophy, sourcing, the space; team photo.
- **Visit & book** – address with a Google Maps link (and an embed only if asked), hours table,
  phone (`tel:`), e-mail (`mailto:`), parking/transport notes, reservation: the booking link from the
  brief or a reservation inquiry form (date, time, guests, name, phone, note) via Web3Forms.

## Content model (Onesto keys)

`home.hero.title`, `home.hero.lead`, `home.hero.photo`, `home.hero.cta` (link), `info.hours`
(rich, shared), `info.address`, `info.phone`, `info.email` (shared across pages), `home.signature`
(list: `name`, `text`, `photo`, `price`), `menu.<section>` (list: `name`, `text`, `price`, `tags`),
`about.body` (rich), `about.photo`, `gallery.home` (gallery).

## Design notes

- Food photography is the hero – large, warm, close crops; generous whitespace around the menu.
- Menu typography: dish name strong, description lighter, price aligned right with tabular figures
  and a dotted leader or clean gap; no tiny grey text.
- Sticky "Rezervovat" button on mobile.

## JSON-LD

`Restaurant` (or `CafeOrCoffeeShop`, `BarOrPub`, `Bakery`): name, image, address
(`PostalAddress`), telephone, `openingHoursSpecification`, `servesCuisine`, `priceRange`,
`acceptsReservations`, `menu` (URL of the menu page), `geo` only with real coordinates.

## Imagery

- hero | 16:9 | Atmospheric interior of the restaurant at golden hour, set tables, warm practical lights, inviting mood, editorial food-magazine photography
- dish-1 | 4:5 | Signature dish plated beautifully on a ceramic plate, top-down three-quarter angle, natural window light, appetising detail
- dish-2 | 4:5 | Second signature dish close-up, shallow depth of field, steam or fresh herbs, rich textures, warm tones
- dish-3 | 4:5 | Dessert or drink close-up on a wooden table, soft side light, inviting and elegant
- team | 3:2 | The chef and team working in the open kitchen, candid motion, warm light, documentary style
