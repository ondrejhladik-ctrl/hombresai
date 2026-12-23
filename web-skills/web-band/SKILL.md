---
name: web-band
description: >-
  Website for a band, musician, DJ, producer or performing artist: strong visual identity, music
  front and centre, upcoming shows, releases, press kit and booking. Use with web-foundation,
  web-design-craft and (for client editing) web-onesto.
label: Band & artist
pages: index:Home, music:Music, shows:Shows, about:About, contact:Booking
schema: MusicGroup
---

# Band & artist website

The site is the artist's stage when they're not on one: identity first, then *listen*, *see them
live*, *book them*. Fans visit on phones – mobile is the main canvas.

## Page map

- **Home** – full-bleed hero (live or press photo, or a looping video if provided) with the name as
  huge display type; the latest release with listening links (Spotify, Apple Music, Bandcamp,
  YouTube – only links from the brief); the next 3 shows; a short bio teaser; social links.
- **Music** – releases as an editable list (cover, title, year, type, listening link); an embedded
  player only when the brief gives an embed URL (Spotify/YouTube `iframe` with `title`,
  `loading="lazy"`).
- **Shows** – upcoming dates as an editable list (date, city, venue, ticket link, sold-out note);
  past shows collapsed or omitted; a clear empty state ("Další koncerty brzy").
- **About** – bio (short + long), members (list: photo, name, role), press quotes only if real,
  downloadable press kit link if provided.
- **Booking** – booking contact (name, e-mail, phone), a booking inquiry form (date, city, event
  type, budget range, message) via Web3Forms, technical rider link if given.

## Content model (Onesto keys)

`home.hero.title`, `home.hero.photo`, `home.release.title`, `home.release.cover`,
`home.release.link` (link), `shows` (list: `date`, `city`, `venue`, `tickets`), `releases` (list:
`cover`, `title`, `year`, `link`), `about.short`, `about.body` (rich), `members` (list: `photo`,
`name`, `role`), `booking.email`, `site.instagram`, `site.spotify` (links, shared).

## Design notes

- Bold identity: oversized type, a distinctive colour pair from the artwork, grain/noise or duotone
  treatment of photos via CSS when it fits the genre.
- Dates are design elements: big day numbers, month abbreviations, tabular figures.
- Marquee lines or rotating type are on-genre here – keep them pausable and off under reduced motion.

## JSON-LD

`MusicGroup` (or `Person` for a solo artist): name, genre, image, `sameAs` (real profiles), `member`,
and an `Event`/`MusicEvent` per upcoming show (startDate, location `Place` with address, offers URL).

## Imagery

- hero | 16:9 | Live concert photo from the crowd, dramatic stage lights and haze, silhouette of the band, energetic, high contrast
- press | 4:5 | Press portrait of the band or artist against a textured wall, moody directional light, confident, editorial
- release | 1:1 | Abstract album cover artwork, bold graphic shapes and texture, no text, striking colour pair
- gallery-1 | 3:2 | Backstage candid moment, warm tungsten light, film grain, documentary style
- gallery-2 | 3:2 | Wide shot of a packed venue from the stage, lights sweeping over the audience
