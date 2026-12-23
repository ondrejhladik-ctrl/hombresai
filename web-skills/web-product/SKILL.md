---
name: web-product
description: >-
  Launch website for a product, app or SaaS: a conversion-focused landing page (problem, product,
  benefits, how it works, proof, pricing, FAQ, call to action) plus pricing and contact. Use with
  web-foundation, web-design-craft and (for client editing) web-onesto.
label: Product launch
pages: index:Home, pricing:Pricing, contact:Contact
schema: Product
---

# Product launch website

One job: turn a curious visitor into a sign-up, pre-order or demo request. Every section answers the
next objection and ends with the same primary call to action.

## Page map

- **Home (long landing page)** – hero: outcome-driven headline, one sub-line, primary CTA + secondary
  ("Jak to funguje"), product visual; the problem in the customer's words; 3–6 benefits (benefit
  first, feature second); "How it works" in 3 steps; product screenshots/renders; social proof only
  if real (quotes, numbers, logos); pricing teaser; FAQ (6–8 real objections, `<details>`
  accordions); final CTA band; footer.
- **Pricing** – plans as cards (name, price, billing period, who it's for, features, CTA), the
  recommended plan highlighted, monthly/yearly toggle only if both prices are given, FAQ on billing,
  VAT note for the Czech market ("ceny bez DPH" / "včetně DPH" as given).
- **Contact** – demo/inquiry form via Web3Forms, support e-mail, company details (IČO/DIČ if given).

## Content model (Onesto keys)

`home.hero.title`, `home.hero.lead`, `home.hero.cta` (link), `home.hero.visual` (image),
`home.benefits` (list: `title`, `text`), `home.steps` (list: `title`, `text`), `home.faq` (list:
`question`, `answer` rich), `pricing.plans` (list: `name`, `price`, `period`, `text`, `cta`),
`contact.email`.

## Design notes

- Clear visual hierarchy, one primary CTA colour used nowhere else.
- Product visuals in device frames or floating cards with soft shadows and a subtle gradient glow.
- Sticky header CTA after scrolling past the hero; FAQ accordions keyboard-accessible.

## JSON-LD

`Product` or `SoftwareApplication` (name, description, image, `offers` with real prices and
`priceCurrency`), `Organization`, and `FAQPage` for the FAQ.

## Imagery

- hero | 16:9 | Sleek product hero render floating in a soft gradient space, studio lighting, premium, minimal, no text
- feature-1 | 4:3 | Person using the product in a bright modern setting, natural candid moment, lifestyle photography
- feature-2 | 4:3 | Close-up detail of the product interface or material, crisp macro, soft reflections
- feature-3 | 4:3 | Team or customer achieving the outcome the product enables, optimistic, natural light
