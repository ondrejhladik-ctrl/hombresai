---
name: web-design-craft
description: >-
  How a hombresai website looks and feels like a studio built it, not an AI template: art direction,
  typography, layout, colour, imagery and motion rules, plus the style directions the Web studio
  offers (Editorial, Dark cinematic, Swiss grid, Warm organic, Luxury serif, Bold brutalist,
  Playful colour, Tech gradient). Use together with web-foundation for every page you design.
---

# Design craft

The goal is a site a client shows off: one clear idea, strong typography, real photography, calm
rhythm, precise details. Decide the art direction first, then build every page from it.

## 1. Art direction first

Before writing HTML, settle (in your head, briefly) and then apply consistently:

- **The idea** – one sentence: what should a visitor feel in the first five seconds?
- **Type pairing** – a display face with character + a quiet text face (or one variable family).
- **Colour** – a dominant base (paper or ink), one accent, one support colour; the client's brand
  colours when the brief gives them. Check contrast.
- **Grid** – 12 columns on desktop with generous margins (`--pad`), 4–6 on mobile.
- **Signature move** – one memorable device used with restraint: oversized type crossing the grid,
  a marquee line, split-screen sections, a sticky image column, numbered sections, a cut-out shape…

## 2. Typography

- A real scale with `clamp()`: hero 56–160 px, h2 36–72 px, body 16–19 px, small 13–14 px.
- Tight leading for display (0.9–1.05), relaxed for text (1.5–1.7); measure 45–75 characters.
- Letter-spacing: slightly negative on big display, positive on small caps labels.
- Use real typographic characters for the site language: „české uvozovky“, “English quotes”, en
  dashes for ranges (10–18 h), non-breaking spaces after Czech one-letter prepositions (v, k, s, z, o, u, a, i).
- Hierarchy through size, weight and space – not through colour noise.

## 3. Layout and rhythm

- Big, confident hero: the brand promise in a few words, one primary call to action, the best image.
- Vary section layouts: full-bleed image, asymmetric two-column, list with large numerals, quote,
  grid of cards only where the content really is a set. Never three identical "icon + text" cards
  in a row as the default.
- Vertical rhythm from a spacing scale (e.g. `calc(24*var(--u))`, `calc(48*var(--u))`, `calc(120*var(--u))`).
- Align to the grid; let one element break it on purpose.
- Every section has a reason and ends by leading somewhere (next section, CTA, page).

## 4. Colour and surfaces

- Gradients are welcome when subtle and purposeful: tonal backgrounds (`linear-gradient` from the
  base colour to a slightly lighter/darker shade), a soft radial glow behind the hero subject,
  buttons with a dark gradient so they stand out from the surface. No rainbow gradients unless the
  style direction asks for colour play.
- Buttons: clear primary (filled, high contrast, a gentle gradient and shadow), secondary (outlined
  or ghost). Hover and focus states always; active state presses slightly.
- Cards and panels separate by fill and shadow rather than hard outlines.

## 5. Imagery

- Use the generated photos in `img/` – they were made for this site. Crop with `object-fit: cover`
  and an intentional `object-position`; keep the aspect ratios listed in the brief.
- Treat images with care: consistent corner radius (or none), consistent grading via a CSS overlay
  only if it helps legibility, captions where they add meaning.
- Text on images needs contrast: a gradient scrim (`linear-gradient(to top, rgb(0 0 0 / .6), transparent)`).
- Icons: a single consistent inline-SVG line set; never emoji as icons.

## 6. Motion

- Subtle and quick: reveals 400–700 ms with `--ease-out`, staggered by 60–90 ms; hover 150–250 ms.
- Motion supports reading order (fade + 12–24 px rise), never blocks content, never loops for
  attention. All of it off under `prefers-reduced-motion`.
- Optional live effects (a WebGL canvas from hombresai Effects) sit behind content as atmosphere
  and must never reduce legibility.

## 7. Details that make it professional

- A real favicon (monogram SVG), a styled 404, styled form states (focus, error, success).
- Consistent link styles (underline offset, hover colour), visible focus rings.
- Thoughtful empty space; no walls of text; short paragraphs; descriptive link text.
- Fast: no unused CSS frameworks, images lazy below the fold, fonts limited to the weights used.

## Style directions

Use the one the brief names (combine with the client's brand colours):

- **Editorial minimal** – paper background, black ink, a serif display (e.g. Fraunces, Newsreader)
  with a clean grotesk, big white space, thin rules used sparingly, magazine-like image crops.
- **Dark cinematic** – near-black graded background, warm or cool accent, large photography with
  scrims, wide letter-spaced labels, slow fades, film-like atmosphere.
- **Swiss grid** – strict grid, Helvetica-like grotesk (Inter Tight, Manrope), flush-left text, red
  or strong single accent, numbers and data as design elements.
- **Warm organic** – soft cream and earthy tones, rounded shapes, humanist sans or soft serif,
  generous photography of materials and people, gentle motion.
- **Luxury serif** – deep tones (ink, bottle green, burgundy) with gold-ish accent used sparingly,
  high-contrast serif, lots of air, small caps labels, slow elegant transitions.
- **Bold brutalist** – raw grid, huge condensed type, hard black borders allowed here, saturated
  flat colour blocks, marquee lines, playful hover states.
- **Playful colour** – bright but harmonious palette, chunky rounded type, stickers/shapes, bouncy
  (but short) micro-interactions.
- **Tech gradient** – dark slate base, soft luminous gradients and glows, glassy panels with
  blur, mono labels, precise UI-like details.

## Avoid

Generic stock layouts (hero + three cards + testimonials + CTA on every page), centered everything,
random emoji, fake logos of "trusted by" companies, fake testimonials, placeholder avatars, carousels
that hide content, light grey text on white, more than two typefaces.
