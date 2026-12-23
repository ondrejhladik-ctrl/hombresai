---
name: web-personal
description: >-
  Personal website for a freelancer, consultant, speaker, coach, author or job seeker: a clear
  personal positioning, proof of work, an about story and simple contact. Use with web-foundation,
  web-design-craft and (for client editing) web-onesto.
label: Personal & CV
pages: index:Home, about:About, projects:Projects, contact:Contact
schema: Person
---

# Personal website

A person, not a company: warm, specific and memorable. The visitor should know in one sentence what
this person does, for whom, and how to reach them.

## Page map

- **Home** – portrait + one-sentence positioning in large type ("Pomáhám kavárnám zdvojnásobit
  online objednávky"); 3 highlights (services, selected projects or talks); a short testimonial only
  if real; contact CTA.
- **About** – story in first person, values, experience as a timeline list (year, role, place),
  skills, education, a downloadable CV link if provided.
- **Projects** – projects/talks/publications as an editable list (image, title, year, text, link).
- **Contact** – e-mail and booking link (Calendly etc. from the brief), short contact form, social
  profiles from the brief.

## Content model (Onesto keys)

`home.hero.title`, `home.hero.lead`, `home.hero.photo`, `home.highlights` (list: `title`, `text`,
`link`), `about.body` (rich), `about.timeline` (list: `year`, `role`, `place`), `projects` (list:
`image`, `title`, `year`, `text`, `link`), `contact.email`, `site.linkedin` (link).

## Design notes

- Personality through typography and one signature colour; a friendly, direct tone of voice.
- The portrait is important – large, well cropped, with breathing room.
- Keep it short: fewer, better sections.

## JSON-LD

`Person`: name, jobTitle, image, url, `sameAs` (real profiles), `knowsAbout`, `worksFor` if given;
`ProfilePage` for the about page.

## Imagery

- portrait | 4:5 | Professional yet warm portrait of the person, soft natural light, neutral background, genuine smile, editorial headshot
- hero | 16:9 | The person at work in a beautiful workspace, candid, natural light, shallow depth of field
- project-1 | 4:3 | A finished project presented elegantly, clean composition, soft shadows
- project-2 | 4:3 | Speaking on a stage or leading a workshop, engaged audience, warm light
