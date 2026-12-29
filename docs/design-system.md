---
description: Visual identity and UI principles (industrial depot look, palette roles, typography, panel and component rules, open details); read before building or styling UI
---

# Design system

Status: the identity, tokens and button theme are implemented; the panel and banner are not. The hazard stripe is the `hazard-stripe` utility in `main.css`. The layout is implemented. Tokens live in `app/assets/css/main.css` (colors, font, radius, control border), the Nuxt UI color and icon mapping and the button theme (uppercase, disabled and loading states) in `app/app.config.ts`, and the font and dark-only color mode in `nuxt.config.ts`. Change this doc first, then those files.

## Idea

A depot: crates, stencils, hazard tape, labelled bays. The UI should feel like a well-run loading dock for your wins: utilitarian, flat, precise, a bit stubborn. Everything is a labelled panel, and amber marks the one thing that matters on screen. It is the visual twin of the voice in `tone-and-voice.md`: crisp, engineering-first, no decoration without a job.

The product pages follow the same register: the landing page reads like a library's front page or a "get started" doc, not a marketing page. Lead with what it does and how to start (connect the MCP server, push, pull), show real commands and output in panels, and state limits plainly. No hero slogans beyond the tagline, no testimonials, no feature-grid padding.

## Palette

| Name          | Hex       | Role                                                                             |
| ------------- | --------- | -------------------------------------------------------------------------------- |
| Dark graphite | `#18191C` | Page background; text on amber                                                   |
| Wet asphalt   | `#2D3139` | Raised surfaces: panel title bars, cards, code blocks, hover and selected fill   |
| Warm concrete | `#E2E4E0` | Text, borders on emphasis, icons, inverted (light-on-dark) fills                 |
| Safety amber  | `#FF7700` | Accent: primary action, active state, focus, the brand `\\` mark, hazard stripes |

Rules:

- The UI is dark only. There is no light theme and no print theme.
- Amber is scarce: at most one amber-filled element per view, plus small accents (corner brackets, focus ring, the `\\` mark). If everything is amber, nothing is.
- Secondary text and quiet borders are concrete at reduced opacity, not new greys. Do not add colors outside the palette without adding them here.
- Pairings that pass WCAG AA for text: concrete on graphite (about 13.7:1), concrete on asphalt (about 10:1), amber on graphite (about 6.6:1), graphite on amber (about 6.6:1), amber on asphalt (about 4.9:1, use for large or bold text only). Never put concrete on amber.

## Typography

- **IBM Plex Mono** for everything in the UI. Regular for body text; uppercase and bold for headings. Labels, buttons and panel titles are uppercase with slight letter spacing.
- **Black Ops One** is the logo typeface only. It ships as SVG logo assets and is never loaded as a web font.
- One size scale, small steps; hierarchy comes from case, weight and color, not from many sizes. Numbers and identifiers use the same mono face, so they align.

## Shape and surface

- Flat. No shadows, gradients, blurs or glows. Depth is graphite versus asphalt plus a 1px border.
- Square corners everywhere (radius 0). No pills, no rounded cards.
- 1px borders in concrete at low opacity; emphasis (focus, selection) raises opacity or switches to amber.
- Spacing on a 4px grid; prefer generous padding inside panels and tight gaps between related labels and values.

## Layout

The narrowest screen we design for is 375px. Every page shares one frame: header, content, footer. The footer sits at the bottom of the viewport on short pages.

The frame is centred and the same width on every page and in both auth states: 1056px on wide screens (1024px and up) and 768px below that, side padding included (`--ui-container` in `main.css`). Content sits in one column, as far left as the page allows, at most 704px wide (the landing page may use the full width). On wide screens, account pages (those in the account menu) have a sidebar of the same links to its left, with the current page marked. Other pages have only the frame's side padding. The page decides this, never the auth state, and declares it in `definePageMeta`: `sidebar: true` for the sidebar, `wide: true` to use the full width.

- **Header**: the logo on the left (60px high, smaller on narrow screens), linking to the dashboard when logged in and to the landing page otherwise. Public page links follow it (none yet), and on the right is either the log in / sign up button (just "Log in" on narrow screens) or, when logged in, the account menu, the same on every page. The header button is secondary, so each page keeps its one amber element.
- **Footer**: legal pages and the GitHub repository link.

## The panel

The core building block:

- A title bar in asphalt with an uppercase label on the left and a small `+` crosshair on the right.
- A graphite body below it, outlined in 1px.
- Corner brackets (L-shaped crop marks) inside the body corners. The active or primary panel has amber corners, thicker (2px) than the quiet 1px concrete ones of other panels, so the difference reads at a glance.
- Labelled swatch-style cards (name above value, in mono) are the pattern for any "item plus metadata" display, such as an entry and its date and tags.

Use panels to group content on a page. Do not nest them more than one level.

## Components

Nuxt UI is the component base; restyle it through theme tokens rather than overriding component CSS.

- **Primary button**: amber fill, graphite uppercase bold text, square. One per view.
- **Secondary button**: transparent, 1px concrete border, concrete text; hover fills asphalt.
- **Copyable block**: text to take elsewhere, set apart from page text as a code block: a graphite title bar with a code icon, the label and a labelled copy button, over an asphalt body. The button itself confirms (`Copied ✓`); only a failure is reported elsewhere. It is primary when copying is the next thing to do.
- **Inputs**: graphite fill (same as the page), a visible 1px border (at least 3:1 against the page), mono text; focus switches the border to amber.
- **Links**: concrete, underlined; hover amber.
- **Confirmations and errors** use the CLI voice from `tone-and-voice.md`, for example `Saved ✓` in a plain line, not a toast with an illustration.
- **Notice**: a small asphalt box with a 1px border, fixed in the bottom right above the footer (full width on narrow screens), for information that asks nothing of the user. The page keeps room for it below its content, so that it never covers a control for good. A close cross is its only control: no accept or decline buttons, no amber.
- **Hazard stripe** (diagonal amber and graphite): reserved for boundaries that matter, such as destructive actions (delete account, restore that replaces all entries) and key-handling warnings. It is a thin band (a few pixels) around the element; it is never a background for body text, and never wider than the warning it marks.
- **Disabled and loading**: amber means "the action", so a disabled control drops amber: asphalt fill, muted text, no border change. Loading keeps the normal state with a spinner, so the two never look alike.
- **Decorative fillers** (`X X X X` cells flanking the tagline banner) are for hero and empty-state banners only, never in working screens.

## Motion

The site should read like plain documentation, so it has no showy animation: nothing that plays on its own, loops (loading spinners aside), bounces or seeks attention. This is a matter of style for what we design, not a guarantee that nothing on screen ever moves. Ordinary browser behaviour, such as a page shifting slightly when a scrollbar appears, is fine and not worth code to suppress.

Small transitions that answer the user's own actions are part of the style. Controls should feel like a mechanical switch: a little resistance, then a quick snap.

- Press and hover feedback is a change of color, border or fill, over 120ms, rather than of size or position.
- Engaging (hover, focus, press) uses `ease-switch` from `main.css`: resistance, then snap. Leaving it (pointer or focus moving away) is a plain ease-out. Releasing a press while still on the control follows `ease-switch` too, since CSS cannot tell that apart from engaging.
- A pressed button fades its text (or, when filled, its fill) and recovers on release. Fade colors, not `opacity`, which makes text appear to shift.
- A menu opens and closes within 100ms, and its button's chevron flips. A dialog opens and closes at once.
- With reduced motion requested, the menu and chevron change instantly; color transitions stay.

## Status colors

Status colors are the one place we borrow from Tailwind's default palette, so Nuxt UI's semantic colors keep working. Use the 400 step on graphite and asphalt. Contrast, computed from the sRGB hex of Tailwind v4's values: green-400 is 9.9:1 on graphite and 7.3:1 on asphalt; red-400 is 6.1:1 on graphite and 4.5:1 on asphalt, which only just passes AA. Red-500 fails on asphalt (3.4:1), so do not go darker.

| Role    | Color            | Note                                                             |
| ------- | ---------------- | ---------------------------------------------------------------- |
| Success | Tailwind `green` | The `✓` and confirmations, not fills                             |
| Error   | Tailwind `red`   | Text and border; destructive confirmations add the hazard stripe |
| Warning | Safety amber     | No separate hue; amber already means "attention"                 |
| Info    | Warm concrete    | Plain text, no color                                             |

Nuxt UI mapping: `primary` and `warning` are a custom scale named `safety`, built around `#FF7700` as the 500 step (Tailwind's own `amber` is a different hue), and `neutral` and `info` are a custom scale named `depot`, running from graphite (900) through asphalt (800) to concrete (200). Status colors are never decoration and never large fills.

## Icons

Icons come through Nuxt UI's Iconify support, from one collection only: IBM's Carbon (`i-carbon-*`). Its square, geometric, flat line style matches the panel brackets and IBM Plex Mono, where Nuxt UI's default Lucide is rounder and softer. Install it locally (`@iconify-json/carbon`) so icons are bundled and not fetched at runtime. Icons are concrete, or amber when active, at 16 or 20px (16px in menus), and accompany or replace a label; they never decorate.

## Brand marks

- The logo is the crate mark plus the `BRAG\\DEPOT` wordmark, in concrete on graphite, with the `\\` in amber. A stacked variant exists.
- Files live in `public/brand/` (`logo-*` wordmarks, `icon-512-*` crate), each with a `dark` variant on a graphite background and a `transparent` one for placing on the UI. The favicon set and web manifest are in `public/`; `nuxt.config.ts` links them.
- The `\\` is the one brand motif. Reuse it sparingly as a divider or bullet, not as texture.
- Tagline style: uppercase, bold, one line, imperative, for example `DROP YOUR WINS. SHIP YOUR REVIEW.`

## Open details
