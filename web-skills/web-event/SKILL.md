---
name: web-event
description: >-
  Website for an event, festival, conference, exhibition or workshop series: date and place up
  front, lineup or speakers, programme, tickets, venue and practical info. Use with web-foundation,
  web-design-craft and (for client editing) web-onesto.
label: Event & festival
pages: index:Home, program:Programme, tickets:Tickets, venue:Venue & info
schema: Event
---

# Event & festival website

Urgency and clarity: *what, when, where, who, how much* in the first screen, then the reasons to come
and every practical answer before the visitor has to ask.

## Page map

- **Home** – hero with the event name, dates and city as big type, a key visual, primary CTA
  ("Koupit vstupenky"); a countdown only when the date is given (JS, accessible fallback text);
  lineup/speakers highlights; what to expect; partners only if provided; newsletter/notify CTA.
- **Programme** – days as tabs or sections, each slot from an editable list (time, title, stage/room,
  performer/speaker, short text); a printable version.
- **Tickets** – ticket types (list: name, price, what's included, link), sales phases, discounts,
  refund policy only if given, the external ticketing link from the brief.
- **Venue & info** – address and map link, transport, parking, accessibility, accommodation tips,
  rules (what to bring), FAQ, contact for press and partners.

## Content model (Onesto keys)

`home.hero.title`, `home.hero.dates`, `home.hero.place`, `home.hero.cta` (link), `home.hero.visual`
(image), `lineup` (list: `photo`, `name`, `role`, `link`), `program.day1` … (list: `time`, `title`,
`stage`, `text`), `tickets` (list: `name`, `price`, `text`, `link`), `venue.body` (rich),
`faq` (list: `question`, `answer`).

## Design notes

- Poster-like identity: bold display type, a strong key colour pair, the dates as a graphic element.
- Lineup as a big typographic list or portrait grid; headliners larger.
- Practical info scannable: icons + short lines, accordions for FAQ.

## JSON-LD

`Event` (or `Festival`, `MusicEvent`, `BusinessEvent`): name, startDate, endDate, eventStatus,
eventAttendanceMode, location (`Place` + `PostalAddress`), image, description, `offers` (price,
priceCurrency, url, availability), `performer`, `organizer`.

## Imagery

- hero | 16:9 | Euphoric festival crowd at dusk with hands in the air, stage lights and confetti, wide angle, vibrant
- venue | 3:2 | The event venue exterior or main hall, architectural photography, golden hour
- lineup-1 | 1:1 | Portrait of a performer or speaker on stage under a spotlight, dark background, dramatic
- lineup-2 | 1:1 | Second performer portrait, colourful rim light, energetic expression
- poster | 4:5 | Abstract poster key visual for the event, bold geometric shapes and gradients, no text
