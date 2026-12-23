---
name: web-agency
description: >-
  Website for an agency, studio, consultancy or B2B service firm: a sharp positioning statement,
  services, case studies with results, process, team and a lead form. Use with web-foundation,
  web-design-craft and (for client editing) web-onesto.
label: Agency & studio
pages: index:Home, services:Services, work:Work, about:Studio, contact:Contact
schema: Organization
---

# Agency & studio website

Buyers skim for three things: *do they get my problem, have they solved it before, can I trust them
with my budget?* Lead with positioning, prove with work, close with an easy first step.

## Page map

- **Home** – positioning headline (specific: who they help and the outcome), sub-line, primary CTA
  ("Domluvit konzultaci"); 2–3 featured case studies with a measurable result each (only real
  numbers from the brief); services overview; process in 3–5 steps; client logos only if provided;
  final CTA band.
- **Services** – each service as a section: the problem, what's included, deliverables, typical
  timeline, starting price only if given; FAQ for objections.
- **Work** – case studies as an editable list (image, client, title, challenge, solution, result,
  tags). Each with an anchor section rather than a separate page unless asked.
- **Studio** – story, values as concrete behaviours, team (list: photo, name, role, short line),
  office photo, careers note if relevant.
- **Contact** – lead form (name, company, e-mail, phone optional, service select, budget range,
  timeline, message, consent) via Web3Forms; direct e-mail/phone; address; response-time promise.

## Content model (Onesto keys)

`home.hero.title`, `home.hero.lead`, `home.hero.cta` (link), `home.cases` (list: `image`, `client`,
`title`, `result`), `services` (list: `name`, `text`, `deliverables`), `process` (list: `step`,
`title`, `text`), `work.cases` (list: `image`, `client`, `title`, `text`, `result`), `team` (list:
`photo`, `name`, `role`), `contact.email`, `contact.phone` (shared).

## Design notes

- Confident typography, clear grid, results as big numbers with labels.
- Case study cards show outcome first ("+38 % rezervací"), then the client.
- One accent colour for CTAs throughout; dark gradient buttons that clearly lift off the surface.

## JSON-LD

`Organization` (or `ProfessionalService`): name, logo, url, `sameAs`, `contactPoint`, address,
`makesOffer` with each service as `Offer` + `Service`.

## Imagery

- hero | 16:9 | Modern studio workspace with a team collaborating around a large table, natural light, refined architectural interior, editorial
- case-1 | 4:3 | Elegant presentation of a digital product or brand identity on devices and print, soft studio light
- case-2 | 4:3 | Brand campaign mockup on a city billboard at dusk, cinematic, realistic
- case-3 | 4:3 | Close-up of design process, sketches and colour swatches on a desk, overhead shot
- team | 3:2 | Candid team portrait in the studio, relaxed and professional, warm daylight
