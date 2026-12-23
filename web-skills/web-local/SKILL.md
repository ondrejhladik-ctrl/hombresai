---
name: web-local
description: >-
  Website for a local service business – salon, barber, clinic, physio, fitness studio, tradesman,
  workshop, photo studio, kindergarten: services with prices, trust, area served, easy booking and
  strong local SEO. Use with web-foundation, web-design-craft and (for client editing) web-onesto.
label: Local services
pages: index:Home, services:Services & prices, about:About us, contact:Contact & booking
schema: LocalBusiness
---

# Local services website

Most visitors arrive from a map or a search on their phone, ready to act. Make calling, booking and
finding the place effortless, and build trust with real people and clear prices.

## Page map

- **Home** – hero with what they do + where ("Fyzioterapie v Brně – Žabovřesky"), primary CTA
  (call or book) and secondary (services); trust strip (years, certifications, real review rating
  only if given); top services with prices "od"; why us (3–4 concrete reasons); team teaser; area
  served; contact block with hours.
- **Services & prices** – categories with editable lists (service, short text, duration, price);
  booking CTA after each category; notes (cancellation policy, vouchers) if given.
- **About us** – the owner/team with photos and qualifications, the space, values, story.
- **Contact & booking** – click-to-call phone, e-mail, address with map link, hours, the booking
  system link from the brief or a booking inquiry form (service, preferred date/time, name, phone),
  parking/transport, company details (IČO).

## Content model (Onesto keys)

`home.hero.title`, `home.hero.lead`, `home.hero.photo`, `home.hero.cta` (link), `home.reasons`
(list: `title`, `text`), `services.<category>` (list: `name`, `text`, `duration`, `price`), `team`
(list: `photo`, `name`, `role`, `text`), `info.phone`, `info.email`, `info.address`, `info.hours`
(rich) – the info keys shared across pages.

## Design notes

- Calm, trustworthy, friendly; large tap targets; sticky call/book bar on mobile.
- Prices aligned in a clean table/list with tabular figures.
- Real faces build trust – team photos large and warm.

## JSON-LD

The most specific `LocalBusiness` subtype (HairSalon, BeautySalon, Physiotherapist, Dentist,
HealthClub, Electrician, Plumber, AutoRepair…): name, image, address, telephone, url,
`openingHoursSpecification`, `priceRange`, `areaServed`, `geo` only with real coordinates,
`hasOfferCatalog` for services.

## Imagery

- hero | 16:9 | Bright, welcoming interior of the business with a professional serving a happy client, natural light, authentic
- service-1 | 4:3 | Close-up of skilled hands performing the main service, precise and clean, soft light
- service-2 | 4:3 | Second service in progress, client relaxed, calm professional atmosphere
- service-3 | 4:3 | Details of tools and products neatly arranged, premium and hygienic look
- team | 3:2 | Friendly team portrait in front of the business, smiling, approachable, daylight
