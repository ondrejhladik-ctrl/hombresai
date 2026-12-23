# Web skills

Professional website know-how for the **Web** studio in hombresai. Each folder is a Claude Code skill
(`SKILL.md` with `name` + `description`), so the same files work in three places:

1. **hombresai Web studio** – every build sends the AI coder (Claude Code, Codex, Gemini or a free
   model) `web-foundation` + `web-design-craft` + the chosen site type + `web-onesto` when the site
   is editable in Onesto.
2. **Claude Code** – *Web → Install skills in Claude Code* copies them to `~/.claude/skills/`, so any
   Claude Code session (for example in a client repo) can use them.
3. **onestoapp** – sites built with `web-onesto` carry the `data-edit` attributes Onesto reads; the
   Web studio exports the page schemas (`onesto-<page>.json`) for *Nastavení webu → Nahrát soubory
   stránek* and inserts the connect script.

| Skill | What it covers |
| --- | --- |
| `web-foundation` | static multi-page structure, tokens, head/SEO, accessibility, forms, deploy files |
| `web-design-craft` | art direction, typography, layout, imagery, motion, the style directions |
| `web-onesto` | data-edit fields, keys, limits, what to mark for client editing |
| `web-restaurant` · `web-band` · `web-portfolio` · `web-agency` · `web-product` · `web-event` · `web-local` · `web-personal` | page maps, content models with Onesto keys, design notes, JSON-LD and image plans per site type |

## Adding a site type

Create `web-skills/web-<id>/SKILL.md` with this frontmatter:

```yaml
---
name: web-<id>
description: >-
  One paragraph: what kind of site and when to use the skill.
label: Name shown in the Web studio
pages: index:Home, menu:Menu, contact:Contact      # file id : page name
schema: Restaurant                                  # schema.org type for JSON-LD
---
```

and an `## Imagery` section whose lines become the default image plan (slot | aspect ratio | prompt):

```
## Imagery

- hero | 16:9 | Atmospheric interior at golden hour, warm light, editorial photography
```

Aspect ratios Gemini can make: 1:1, 2:3, 3:2, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9.
