---
name: web-portfolio
description: >-
  Portfolio website for a photographer, designer, architect, illustrator, filmmaker or creative
  studio of one: the work is the hero, with curated projects, a confident about page and an easy
  way to commission. Use with web-foundation, web-design-craft and (for client editing) web-onesto.
label: Portfolio
pages: index:Home, work:Work, about:About, contact:Contact
schema: Person
---

# Portfolio website

Curated, quiet, confident. The interface steps back so the work can speak; every detail (crop,
spacing, caption) shows the same care as the work itself.

## Page map

- **Home** – a short statement (who + what + for whom) in large type, then a curated selection of
  3–6 projects as large images with title and discipline; a client list only if real; contact CTA.
- **Work** – all projects as an editable list or grid (cover image, title, year, discipline, short
  text). Optional filter by discipline only with ≥ 8 projects. Each project may open a dedicated
  section on the same page (anchor) with more images – avoid separate pages unless the brief asks.
- **About** – portrait, bio in first person, approach, services, selected clients/awards/exhibitions
  only when given, CV-style list.
- **Contact** – e-mail first (big, clickable), availability note, a short commission form
  (name, e-mail, project type, budget range, timing, message), social profiles from the brief.

## Content model (Onesto keys)

`home.statement`, `home.featured` (list: `image`, `title`, `discipline`, `year`), `work.projects`
(list: `image`, `title`, `year`, `discipline`, `text`), `about.photo`, `about.body` (rich),
`about.services` (list: `name`, `text`), `contact.email`, `contact.availability`.

## Design notes

- Grids that respect image proportions (masonry via CSS columns or an asymmetric grid); no forced
  square crops of landscape work.
- Captions small and precise; numbers for project order give an editorial feel.
- Hover reveals (title, year) must also be visible on touch devices.
- Lightbox only if built accessibly (focus trap, Escape, arrow keys, alt text) – otherwise link to
  the full image.

## JSON-LD

`Person` (or `Organization` for a studio): name, jobTitle, image, `sameAs`, `address` (city only if
given); `CreativeWork` items for featured projects are optional.

## Imagery

- hero | 16:9 | Signature portfolio piece shown large, refined composition, gallery-quality lighting, minimal background
- work-1 | 4:5 | Portfolio project image, strong concept, clean editorial composition, consistent colour grading
- work-2 | 4:5 | Second portfolio project, different subject, same refined visual language
- work-3 | 4:5 | Third portfolio project, detail shot showing craft and texture
- about | 4:5 | Environmental portrait of the creative in their studio, natural window light, calm and confident
