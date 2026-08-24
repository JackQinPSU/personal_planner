# Handoff: Internship Planner — "Arcade" animated UI

## Overview

The existing Next.js app (`personal_planner`) is a functional internship-application tracker with XP, levels, streaks, and five "pillars" — but the UI is flat, static, and unrewarding. This handoff redesigns all six screens around a **dark, textured, arcade-console aesthetic** with a full reward-animation layer: XP bursts, level-up strobes, streak flames, confetti, and stage-advance flashes.

Every screen keeps the existing information architecture, routes, data model, and business logic. **Nothing about the API, Prisma schema, or `lib/` calculations changes.** This is a presentation-layer replacement plus new micro-interactions.

## About the design files

The files in `design_files/` are **design references written as self-contained HTML** — prototypes showing intended look and behavior. They are **not production code to copy**. They use a bespoke declarative-template runtime (`support.js`, `<x-dc>`, `{{ holes }}`, `<sc-for>`, `<sc-if>`) that exists only in the design tool.

Your task is to **recreate these designs inside the existing `personal_planner` Next.js app**, using its established patterns:

- Next.js App Router, `"use client"` components
- Tailwind CSS v4 (`@import "tailwindcss"` in `app/globals.css`)
- `lucide-react` for icons
- `recharts` for the donut chart, `d3-sankey` for the flow chart
- `@headlessui/react` for listboxes/dialogs
- SWR-style hooks already in `lib/` (`useApplications`, `useCategories`, etc.)
- `cn()` from `lib/cn.ts` for class composition

Read the logic classes in the design files to extract exact values (hex codes, timings, easings, geometry) — but re-express all of it as Tailwind classes and React components. Inline styles in the design files are an artifact of the design tool, not a recommendation.

## Fidelity

**High-fidelity.** Colors, typography, spacing, animation durations, and easing curves are final. Recreate pixel-accurately. Every hex value and timing in this README was taken directly from the design files.

---

## Design tokens

Add these to `app/globals.css` as a dark theme. The app currently ships light-only (`--background: #fafafa; --foreground: #18181b; color-scheme: light`). The arcade UI is **dark-only** — replace those values rather than adding a toggle, unless the user asks for both.

### Surfaces

| Token | Hex | Use |
|---|---|---|
| `bg-base` | `#0e0f12` | Page background |
| `bg-panel` | `#131417` | Sidebar, table shell, toolbars |
| `bg-card` | `#191b20` | Card interiors, table header row |
| `bg-inset` | `#0f1013` | Inset wells: progress tracks, inputs, chips, sidebar footer |
| `bg-hover` | `#1c1e24` | Sidebar nav hover, row hover |
| `bg-hover-strong` | `#1e2027` | Stat-card hover, legend-row hover |
| `bg-outside` | `#101115` | Month-grid cells outside current month |

### Borders

| Token | Hex | Use |
|---|---|---|
| `border-strong` | `#2a2c33` | Card and panel borders |
| `border-mid` | `#23252c` | Inner dividers, inset ring (`inset 0 0 0 1px`) |
| `border-soft` | `#22242b` | Sidebar edge, table header divider; also the *empty* state of segment/tick bars |
| `border-faint` | `#1c1e24` | Table row dividers, time-grid column and hour lines |

### Text

| Token | Hex | Use |
|---|---|---|
| `text-primary` | `#f4f4f5` | Headings, primary numerals |
| `text-secondary` | `#e4e4e7` | XP numerator |
| `text-body` | `#c7cad2` | Body text, legend labels, table cells |
| `text-muted` | `#8b90a0` | Secondary labels, inactive nav |
| `text-dim` | `#6b7080` | Section eyebrows, meta |
| `text-faint` | `#4b5060` | Hour labels, placeholders, denominators |
| `text-ghost` | `#3f4250` | Delete icons at rest, out-of-month day numbers |

### Accents

| Token | Hex | Meaning |
|---|---|---|
| Primary / flame | `#fb923c` | Active nav, XP fill, streak, primary CTA, active toggles |
| Primary light | `#fdba74` | Text on primary-tinted surfaces |
| XP crest | `#fcd34d` | Last ~5 XP segments, floating "+N XP" text |
| Success | `#4ade80` | Offers, completion, copied state |
| Info | `#22d3ee` / `#67e8f9` | Networking, "furthest reached" target |
| Danger | `#f87171` | High priority, delete hover, now-line |
| Warning | `#fbbf24` | Neglected-pillar callout |

Primary-tinted surface: `rgba(251,146,60,.12)` background + `inset 0 0 0 1px rgba(251,146,60,.4)`.
Primary button: `1px solid #fb923c` border, `rgba(251,146,60,.14)` background, `#fdba74` text; on hover `rgba(251,146,60,.24)` + `0 0 20px rgba(251,146,60,.3)`.

### Pillar colors

Brighter than the current light-theme values so they read on dark. Update `pillarMeta` in `lib/types.ts` (or add a dark variant):

| Pillar | Current | Arcade |
|---|---|---|
| Fundamentals | `#7c3aed` | `#8b5cf6` |
| Interview Prep | `#2563eb` | `#3b82f6` |
| Applications | `#c2410c` | `#f97316` |
| Experience | `#15803d` | `#22c55e` |
| Networking | `#0891b2` | `#06b6d4` |

### Status colors (applications)

Each is `{color, border, bg}`. Border/bg are alpha tints of the color.

| Status | Color | Border | Background |
|---|---|---|---|
| APPLIED | `#a1a1aa` | `#3f4250` | `#0f1013` |
| OA | `#a78bfa` | `rgba(167,139,250,.45)` | `rgba(167,139,250,.1)` |
| ROUND1 | `#60a5fa` | `rgba(96,165,250,.45)` | `rgba(96,165,250,.1)` |
| ROUND2 | `#22d3ee` | `rgba(34,211,238,.45)` | `rgba(34,211,238,.1)` |
| FINAL | `#fb923c` | `rgba(251,146,60,.45)` | `rgba(251,146,60,.1)` |
| OFFER | `#4ade80` | `rgba(74,222,128,.5)` | `rgba(74,222,128,.12)` |
| ACCEPTED | `#22c55e` | `rgba(34,197,94,.5)` | `rgba(34,197,94,.14)` |
| REJECTED | `#f87171` | `rgba(248,113,113,.4)` | `rgba(248,113,113,.08)` |
| WITHDRAWN | `#a8a29e` | `#3f4250` | `#0f1013` |
| GHOSTED | `#78716c` | `#3f4250` | `#0f1013` |

Priority: HIGH `#f87171`, MEDIUM `#fb923c`, LOW `#8b90a0` / `#6b7080`.

Event categories (planner): Study `#6366f1`, Research `#0ea5e9`, Internship Prep `#f59e0b`, Applications `#ec4899`, Personal `#10b981`. Event chip background is the category color at `2b` alpha with a `3px` left border in the solid color.

### Typography

Two families, already in the app via `next/font/google`:

- **Geist** — body copy, event titles, table cells, textareas
- **Geist Mono** — *everything structural*: all labels, numerals, buttons, nav, badges, eyebrows

Mono is the defining choice of this design. Numerals use `font-variant-numeric: tabular-nums` everywhere they can change.

| Role | Spec |
|---|---|
| Page eyebrow (`h1`) | Mono 600 · 11px · `letter-spacing: .26em` · uppercase · `#6b7080` |
| Page title | Mono 600 · 22px · `#f4f4f5` |
| Section eyebrow | Mono 600 · 10px · `.22em`–`.24em` · uppercase · `#6b7080` |
| Nav item | Mono 500 (600 active) · 11px · `.12em` · uppercase |
| Hero level numeral | Mono 600 · 52px/1 · `#fb923c` · `text-shadow: 0 0 22px rgba(251,146,60,.45)` |
| Streak numeral | Mono 600 · 42px/1 (34px in ledger) · `#f4f4f5` |
| Stat numeral | Mono 600 · 30px/1.05 · `#f4f4f5` |
| XP readout | Mono 600 · 20px · `#e4e4e7`, denominator `#4b5060` |
| Badge / pill | Mono 600 · 9–10px · `.08em`–`.12em` · uppercase |
| Table cell | Geist 400 · 13px · `#c7cad2`; company column 500 · `#f4f4f5` |
| Body paragraph | Geist 400 · 13px/1.65 · `#c7cad2` |
| Hour label | Mono 400 · 10px · `#4b5060` |

### Geometry

Radii: `3px` inner chips and segments · `4px` buttons, inputs, badges, inset wells · `5px` sidebar footer, stat cards · `6px` cards and panels · `9999px` pills and dots.

Spacing: page padding `32px`; card padding `18–22px`; card gap `14–16px`; sidebar width `224px`; content max-width `1152px` (dashboard, applications), `1200px` (planner), `880px` (ledger, networking), `760px` (review).

Two glow idioms, used constantly:
- Small colored dot: `width/height: 5–8px` + `box-shadow: 0 0 7–10px <color>`
- Filled progress: `box-shadow: 0 0 9–12px <color>` on the fill element only

### CRT texture

Every page background carries a scanline overlay. Put it on the app shell once:

```css
background-color: #0e0f12;
background-image:
  repeating-linear-gradient(0deg,  rgba(255,255,255,.020) 0 1px, transparent 1px 3px),
  repeating-linear-gradient(90deg, rgba(255,255,255,.012) 0 1px, transparent 1px 4px);
```

---

## Motion system

All animations are CSS keyframes. Every duration is written `calc(<base> / var(--jspeed, 1))` so a single CSS variable scales the whole system — keep this; it is the tuning knob and the reduced-motion lever.

Two easings only:
- **Settle** `cubic-bezier(.16, 1, .3, 1)` — entrances, progress fills, layout
- **Spring** `cubic-bezier(.34, 1.56, .64, 1)` — anything that should overshoot: counters, hovers, button presses

### Keyframes

| Name | Base duration | Definition |
|---|---|---|
| `j-enter` | .5–.55s | `opacity 0→1`, `translateY(14–16px)→0` |
| `j-card` | .5s | `opacity 0→1`, `translateY(12px) scale(.985)→none` |
| `j-row` | .4–.45s | `opacity 0→1`, `translateX(-10px)→0` |
| `j-evt` | .4–.45s | `opacity 0→1`, `translateY(6px) scale(.97)→none` |
| `j-pop` | .4–.5s | `scale(.7) → 1.14–1.16 @60% → 1` |
| `j-float` | 1.2–1.35s | rises `-44…-52px` while fading; `18%` keyframe overshoots to `scale(1.06–1.08)` |
| `j-flicker` | 1.7–2.4s, infinite | `scale(1) rotate(-1.5deg)` → `scale(1.1) rotate(2deg)` @35% → `scale(.95) rotate(-2.5deg)` @65% |
| `j-blink` | 1.6–2s, infinite | `opacity 1 → .25 @50% → 1` |
| `j-banner` | 1.6–2.25s | in at 20%, hold to 78%, out; `translateY(10px) scale(.94)` → none → `translateY(-8px)` |
| `j-scan` | .9s (or 1.4s linear infinite) | `translateX(-110% → 320–360%)` |
| `j-ring` | .9–1s | `scale(.5) opacity .8` → `scale(2.6–2.8) opacity 0` |
| `j-conf` | 1.1–1.2s | `translate(0,0) scale(1) opacity 1` → `translate(var(--dx), var(--dy)) scale(.4) opacity 0` |
| `j-nowpulse` | 2.4s, infinite | box-shadow `0` → `0 0 12px rgba(248,113,113,.9)` @50% → `0` |
| `j-draw` | 1.1s | `stroke-dashoffset: 1 → 0` with `pathLength="1"` on the path |
| `j-check` | .5s | `stroke-dashoffset: 24 → 0` with `stroke-dasharray: 24` |
| `j-glowrow` | .9s | `rgba(251,146,60,.22)` → `transparent` |

Reduced motion, verbatim:

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
  }
}
```

### Transition conventions

| Property | Duration |
|---|---|
| Progress width / donut arcs | `.7–.85s` settle |
| Color, border, background | `.16–.2s` |
| Hover transform | `.14–.22s` spring |
| Segment / tick fill | `.35s ease` |

Hover vocabulary: nav `translateX(2px)`; cards `translateY(-2…-3px)` + border to `#4b5060`; buttons `translateY(-1px)`; list rows `translateX(2–3px)`; active press `scale(.97–.98)`.

### The `key` remount trick

Counters animate by **remounting**, not by animating a number. Every changing numeral has a `key` bound to its value and a `j-pop` animation — when the value changes, React remounts the node and the pop replays. Preserve this: `<span key={level} className="animate-pop">{level}</span>`. Applies to level, streak, all four funnel stats, status badges, and tab counts.

### Reward moment catalogue

Implement these as a small shared hook (`useJuice()`) exposing `spawnFx(label)`, `spawnConfetti()`, and `flash(key, ms)`.

**Floating text (`spawnFx`)** — appends `{id, label}` to an array, removes it after ~1.4s. Rendered absolutely, `left: 50%`, `translate(-50%)` inside `j-float`. Mono 600 · 14–17px · `#fcd34d` · `text-shadow: 0 0 16px rgba(252,211,77,.75)`. Networking uses cyan `#67e8f9` instead.

**Confetti (`spawnConfetti`)** — 14–18 particles, `7–8px` rounded squares. Per particle: `angle = i/n * 2π + random()*0.35`, `distance = 50–130px`, then set `--dx`/`--dy` custom properties and run `j-conf`. Palette `#fbbf24 #fb923c #4ade80 #22d3ee #a78bfa #fff`. Cleared after 1.3s. Gated behind a `confetti` preference.

| Trigger | Effect |
|---|---|
| Log an entry | `+N XP` float; XP number tweens over 650ms with cubic ease-out; segment bar refills |
| Level up | Full-card overlay `rgba(19,20,23,.84)` + "LEVEL UP" in mono 600 · 26–34px · `.2em` · `#fb923c` with `0 0 30px` glow; `j-scan` sweep across the XP bar; ring burst behind the flame; confetti |
| Extend streak | `+1 DAY` float; new tick lights with orange glow; numeral pops |
| Advance a stage | Row flashes `j-glowrow`; status badge pops; float reads `COMPANY → NEXT STAGE` |
| Get an offer | Green radial wash over the momentum card; "OFFER" banner; confetti; float |
| Complete all pillars | Panel overlay + "ALL PILLARS CLEAR" in `#4ade80` with `0 0 24px` glow; confetti |
| Rate the day (first time) | Streak increments, `+1 XP · DAY RATED` float, confetti |
| Save weekly review | Check icon draws (`j-check`), "Review saved · +12 XP" banner, confetti |
| Drag an event | Live time label; shadow lifts to `0 12px 28px -8px rgba(0,0,0,.8)` + `0 0 0 1px <category>`; `filter: brightness(1.35)`; float shows `START → END` on drop |

XP counter tween (not CSS — a JS interval):
```js
const t = Math.min(1, (performance.now() - start) / 650);
const eased = 1 - Math.pow(1 - t, 3);
setDisplay(Math.round(from + (to - from) * eased));
```

---

## Shared shell

Replace `components/layout/Sidebar.tsx`.

- `224px` wide, `#131417`, right border `1px #22242b`, padding `20px 12px`
- Wordmark block: "INTERNSHIP" mono 600 · 10px · `.24em` · `#6b7080`, then "PLANNER" mono 600 · 14px · `.08em` · `#f4f4f5`
- Nav items: `gap: 3px`, radius `4px`, padding `9px 10px`, `15px` lucide icon, mono 500 · 11px · `.12em` · uppercase, `#8b90a0`
- Hover: `#1c1e24` background, `#f4f4f5` text, `translateX(2px)`
- Active: `rgba(251,146,60,.12)` background, `#fdba74` text, `inset 0 0 0 1px rgba(251,146,60,.4)`, **plus an absolutely-positioned rail** — `left: 0; top: 6px; bottom: 6px; width: 2px; border-radius: 2px; background: #fb923c; box-shadow: 0 0 10px rgba(251,146,60,.8)`
- Footer card (`margin-top: auto`, `#0f1013`, `1px #22242b`, radius `5px`, padding `11px`): eyebrow mono 400 · 9px · `.16em` · `#6b7080`, then a live readout in mono 600 · 12px preceded by a `6px` blinking dot (`j-blink`, `0 0 8px` glow). Per page: Dashboard `LVL 5 · 12D` (green), Applications `N ACTIVE` (green), Ledger `2H 10M LOGGED` (orange), Planner `NH SCHEDULED` (cyan), Review `N/6 ANSWERED` (color follows progress), Networking `N SENT · N REPLIED` (cyan).

Nav order and routes are unchanged: Dashboard `/`, Applications `/applications`, Networking `/networking`, Ledger `/ledger`, Planner `/planner`, Weekly Review `/review`.

Page headers are consistent everywhere: eyebrow + 22px mono title on the left, controls on the right, `18–22px` bottom margin, `j-enter` on mount. Prev/Today/Next date navigators are a single `4px` bordered group on `#131417` with `1px #2a2c33` dividers between segments.

Segmented toggles (Today/Week, Day/Week/Month, Table/Flow): outer `1px #2a2c33` on `#131417`, radius `4px`, `2px` padding; buttons radius `3px`, mono 600 · 10px · `.12em` · uppercase; active `#fb923c` background with `#131417` text; inactive transparent with `#8b90a0`.

---

## Screen 1 — Dashboard (`app/page.tsx`)

Source of truth: `design_files/Dashboard Arcade.dc.html`. Replaces `MomentumBar`, `StatsCards`, `LedgerCard`, `TodayAgenda`, `CategoryBreakdownChart`.

**Header** — eyebrow "DASHBOARD", title is the full date uppercased (`{weekday, month, day}`). Right side: a `1px #2a2c33` chip on `#131417` with a blinking orange dot reading `WEEK {n} · {hours}H LOGGED`.

**Momentum panel** (`#191b20`, `1px #2a2c33`, radius `6px`, padding `22px`, `inset 0 1px 0 rgba(255,255,255,.05)`, `overflow: hidden`)

Left cluster: a `64px` square well (`#0f1013`, `1px #2a2c33`, radius `6px`) holding a `30px` lucide `Flame` in `#fb923c` with `drop-shadow(0 0 12px rgba(251,146,60,.65))`, wrapped in a span running `j-flicker` at 2.2s. Beside it: "MOMENTUM" eyebrow, then `LVL` in mono 600 · 13px · `.16em` · `#6b7080` followed by the level in mono 600 · 52px · `#fb923c`.

Right cluster: the "FURTHEST · {STAGE · COMPANY}" chip (cyan `Target` icon, border lightens to `#4b5060` on hover), and a right-aligned XP readout `{xp}` / `{need}` with "XP TO LVL {n+1}" beneath.

**XP bar**: 30 segments in a `gap: 3px` flex row, each `flex: 1`, `height: 22px`, radius `2px`. Filled segments `#fb923c` with `0 0 9px rgba(251,146,60,.5)`; the last five filled use `#fcd34d`; empty are `#22242b`. `background`/`box-shadow` transition `.35s ease`. Compute `filled = round(xpPct / 100 * 30)`.

On level-up: `j-scan` sweep (`24%`-wide white gradient) across the bar, plus the full-panel overlay.

**Funnel** — eyebrow + "View applications" link, then four cards in a 4-column grid, `gap: 10px`. Each: `#191b20`, `1px #2a2c33`, radius `5px`, padding `16px`, `overflow: hidden`, with a `3px` full-height accent bar pinned right — `#3f4250` for Total and Closed, `#60a5fa` for In Progress, `#4ade80` for Offers. Numeral mono 600 · 30px with `key`-driven pop; label mono 400 · 9px · `.14em` · uppercase. Entrance staggered `0/60/120/180ms`. Hover `translateY(-3px)` + `#4b5060` border + `#1e2027`.

Below: stage pills for any stage with a count > 0 — `1px #2a2c33` on `#0f1013`, radius `4px`, a `5px` glowing square in the stage color, then `{n} {label}` in mono 500 · 10px uppercase. Pops on change via `key`.

**Ledger panel** — two columns, `250px` + `1fr`, `gap: 28px`.

Left: `32px` flickering flame, streak numeral mono 600 · 42px, "DAYS / IN A ROW" stacked in mono 400 · 10px. Then 14 ticks (`flex: 1`, `height: 24px`, radius `2px`) — lit `#fb923c` + `0 0 10px rgba(251,146,60,.45)`, unlit `#22242b`. Then the neglected callout when Networking < 1h: `1px rgba(217,119,6,.45)` on `rgba(217,119,6,.1)`, radius `4px`, `AlertTriangle` in `#fbbf24`, text mono 400 · 10px/1.5 uppercase in `#fbbf24`. Then the full-width primary "+ LOG IT" button.

Right: five pillar rows, `gap: 11px`. Each row: `112px` mono label · `10px` uppercase `#8b90a0`; a `flex: 1` track `height: 10px`, radius `2px`, `#0f1013`, `inset 0 0 0 1px #23252c`; fill in the pillar color with `0 0 10px <color>` when hours ≥ 2, width transitioning `.85s` settle; `52px` right-aligned hours in mono 500 · 10px `#c7cad2`; `58px` right-aligned push/maintain tag in mono 400 · 9px `#6b7080`.

**Today** — event rows: `1px #23252c` on `#0f1013`, radius `4px`, padding `10px 12px`, a `2px` glowing left rail in the category color, `62px` mono time, then the title in Geist 400 · 13px `#e4e4e7`. Hover `translateX(3px)` + `#4b5060` + `#1c1e24`. Staggered `60ms`.

**Time by Category** — `164px` donut, `24px` stroke, `5px` gap between arcs, track `#22242b`, rotated `-90deg`, arcs transitioning `stroke-dasharray`/`-dashoffset` over `.7s` settle so period switches re-tween. Center: total hours mono 600 · 22px over "TOTAL" mono 400 · 9px · `.18em`. Legend rows have `7px` glowing square, uppercase mono name, right-aligned hours; hover `#1e2027` + `translateX(2px)`.

Keep `recharts` if you prefer, but you must add the arc transition — the current `PieChart` has none.

**Demo bench** — the fixed bottom bar firing each reward moment is a **prototype affordance only**. Do not ship it; it exists so the animations can be reviewed.

---

## Screen 2 — Applications (`app/applications/page.tsx`)

Source: `design_files/Applications Arcade.dc.html`. Replaces `ApplicationsTable`, `StatusBadge`, `SankeyChart`.

Header: eyebrow, `{n} TRACKED`, one line of description, and a primary "ADD APPLICATION" button.

Toolbar: Table/Flow segmented toggle, then (table view only) filter chips — All, Active, OA, 1st, 2nd, Final, Offer, Rejected. Active chip `1px #fb923c` on `rgba(251,146,60,.14)` with `#fdba74`; inactive `1px #2a2c33` on `#131417` with `#6b7080`.

**Table** — shell `1px #2a2c33` on `#131417`, radius `6px`, `overflow: hidden`. Header row `#191b20` with `1px #22242b` bottom border, padding `10px 14px`, mono 600 · 9px · `.16em` uppercase `#6b7080`. Column widths: Company `150px`, Role `flex: 1`, Location `104px`, Season `78px`, Applied `92px`, Status `126px`, Prio `66px`, actions `52px`.

Sortable headers (Company, Role, Applied, Status) are borderless buttons carrying a small chevron SVG: unsorted uses a double-headed glyph at `opacity: .5`, sorted uses a single up or down arrow at full opacity; active header text goes `#f4f4f5`. Toggling the same key flips direction; a new key resets to `asc`.

Rows: `1px #1c1e24` bottom border, padding `9px 14px`, hover `#191b20`, entrance `j-row` staggered `22ms` (capped at 14 rows).

The status cell is a **button, not a listbox** — clicking advances the application one step along `APPLIED → OA → ROUND1 → ROUND2 → FINAL → OFFER`. Styled from the status token trio, with a `5px` glowing square, mono 600 · 10px uppercase; hover `translateY(-1px)` + `0 0 14px <border>`. Advancing sets `moved = id` for ~1s, which paints a `j-glowrow` overlay across the row, and fires a float; landing on OFFER fires the fixed-position green wash + "OFFER" banner + confetti.

Keep the existing Headless UI listbox available too if full status control matters — but click-to-advance is the interaction that makes the table feel alive, so it should be the primary gesture.

Action cells: a `Users` link to networking (hover `#22d3ee`) and a `Trash2` delete (hover `#f87171`), both `translateY(-1px)` on hover, `#3f4250`/`#4b5060` at rest.

Empty state: `56px` vertical padding, centered mono 400 · 12px · `.1em` uppercase `#4b5060`.

**Flow view** — a hand-rolled SVG Sankey, `viewBox="0 0 1040 440"`, `min-width: 720px`, node width `14px`.

Data derivation matches `lib/sankeyData.ts`: for each application, walk from `APPLIED` up to its furthest reached stage, incrementing each node and each consecutive link; if the application is terminal (`REJECTED`/`WITHDRAWN`/`GHOSTED`) also increment that terminal node and link it from the stage where it died (`rejectedAtStage`).

Layout: six stage nodes at `x = 40 + i * ((1040 - 400) / 5)`, each vertically centered on its own height; three terminal nodes stacked at `x = 1040 - 150` with `26px` gaps. Height scale `(440 - 120) / totalApplications`. Links are cubic Béziers with control points at the horizontal midpoint, stroke = destination node color at `.32` opacity, thickness proportional to flow, and they draw in via `pathLength="1"` + `j-draw` staggered `50ms`. Stage labels are right-anchored to the left of their node; terminal labels are left-anchored to the right. Both read `LABEL (n)` in mono 500 · 12px `#c7cad2`.

You may keep `d3-sankey` instead — but the current version has no draw-in animation and no dark palette, so both need adding either way.

---

## Screen 3 — Ledger (`app/ledger/page.tsx`)

Source: `design_files/Ledger Arcade.dc.html`. Replaces `ActivityStrip`, `DailyPlanner`, `WeeklyPillarProgress`, `DayRatingPicker`, `QuickAddEntry`, `EntryList`. Content max-width `880px`. Day navigation keeps the existing `?date=` search-param pattern.

**Streak card** — `22px` flickering flame, then `{n} ACTIVE DAYS IN A ROW` in mono 600 · 15px · `.06em` with the numeral popping on change; "LAST 14 DAYS" right-aligned in mono 400 · 9px `#4b5060`. Below, 14 bars (`height: 26px`, radius `2px`, `gap: 5px`) — lit `#fb923c` + glow, unlit `#22242b`; today's cell, if unlit, gets `inset 0 0 0 1px #4b5060`. Each bar hovers `translateY(-2px)` and carries a `title`. Confetti mounts here.

**Neglected banner** — same treatment as the dashboard callout, at panel width.

**Today's plan** — three rows (Primary push / Secondary push / Maintain), each with a mono label plus a dim hint ("your main focus today", "optional", "prevent stagnation") and a wrapping row of pill buttons, radius `9999px`, padding `6px 12px`. Selected pills take the pillar color for border and text with a `26`-alpha background. Selection rules from `DailyPlanner`: secondary excludes the primary, maintain excludes both, re-clicking clears.

**Weekly pillar progress** — eyebrow plus a right-aligned `{n}H THIS WEEK`, then the same five-row bar layout as the dashboard, with the trailing column showing session count as `{n}×`.

**Day rating** — three equal-width buttons (Rough 😕 / OK 🙂 / Good 😄), `20px` emoji above a mono 500 · 10px · `.12em` label, `1px #2a2c33` on `#0f1013`, radius `5px`, padding `12px`, hover `translateY(-2px)`. Selected takes the primary treatment. First rating of the day increments the streak and fires confetti + a `+1 XP · DAY RATED` float.

**Log a session** — pillar chips (same pill treatment), then a Push/Maintain segmented toggle with a live hint ("Major focus — 1.5–3+ hrs" / "Prevent stagnation — 10–45 min"), a task text input (`flex: 1`, `min-width: 200px`), a numeric minutes input (`64px`, centered), duration preset pills (15/30/60/90/150), and a 2-row output textarea.

Inputs: `1px #2a2c33` on `#0f1013`, radius `4px`, padding `10px 12px`, Geist 400 · 13px `#f4f4f5`, `outline: none`, placeholder `#4b5060`. Focus: `border-color: #fb923c` + `box-shadow: 0 0 0 3px rgba(251,146,60,.15)`.

Submitting prepends the entry with `j-row`, adds hours and a session to that pillar, awards `round(minutes * 0.1 * (push ? 1.5 : 1))` XP, floats `+N XP`, and on level-up shows the panel overlay + confetti. Reset task/output and set duration back to 30.

**Entries list** — each row `1px #23252c` on `#0f1013`, radius `4px`, padding `9px 11px`: pillar badge (color-tinted), intensity badge (Push is solid `#fb923c` on `#131417` text; Maintain is outline), duration in mono 600 · 11px `#fdba74`, task in Geist 500 `#f4f4f5`, output truncated in `#6b7080`, and a right-aligned trash button. Hover `translateX(3px)` + `#4b5060`. Empty: 'Nothing logged yet — even "day ok" counts'.

Duration formatting: `<60 → "45m"`, exact hours → `"2h"`, otherwise `"1h 30m"`.

---

## Screen 4 — Planner (`app/planner/page.tsx`)

Source: `design_files/Planner Arcade.dc.html`. Replaces `WeekView`, `TimeGrid`, `CategoryLegend`. Max-width `1200px`. Keep the `?date=`/`?view=` param pattern.

Constants: **hour height `48px`**, snap `15` minutes, minimum duration `15` minutes.

Toolbar: category filter pills on the left (a `7px` square that goes `#3f4250` and loses its glow when the category is filtered out, text dims to `#4b5060`), date navigator and Day/Week/Month toggle on the right. Also a secondary "TASK BLOCK" button and a primary "ADD EVENT".

**Time grid** — header strip `#191b20` with a `56px` gutter then one column per day; each shows the weekday abbreviation in mono 500 · 9px · `.16em` and the date in a `24px` square: today is `#fb923c` on `#131417` text with `0 0 14px rgba(251,146,60,.55)`, otherwise transparent on `#c7cad2`.

Body scrolls with `max-height: 600px`. Gutter labels are `48px` tall, offset `top: -7px`, right-aligned, mono 400 · 10px `#4b5060`; the midnight label is blank. Columns are `1152px` tall (24 × 48) with `cursor: crosshair` and two layered repeating gradients — solid `#1c1e24` hour lines every `48px`, and `rgba(28,30,36,.55)` half-hour lines every `24px`.

**Ghost slot**: pointer-move over a column computes `clamp(round((clientY - top) / (48/60) / 15) * 15, 0, 1425)` and renders a `22px` dashed placeholder (`1px dashed rgba(251,146,60,.6)` on `rgba(251,146,60,.08)`) at that minute with the formatted time inside. Clicking creates a 60-minute event there and floats `+ {time}`.

**Events** — absolutely positioned: `top = start/60 * 48 + 1`, `height = (end-start)/60 * 48 - 2`. Overlaps resolve by grouping intersecting events and splitting the column: `left: calc(col/cols * 100% + 2px)`, `width: calc(1/cols * 100% - 4px)`. Styling: category color at `2b` alpha, `3px` solid left border, radius `4px`, padding `4px 6px`, title Geist 500 · 11px `#f4f4f5`, time mono 400 · 10px `#c7cad2`. `touch-action: none`, `user-select: none`, `cursor: grab`.

**Drag** — pointer-down captures the pointer and stores `{id, mode, pointerId, y0, s0, e0}`. On move, `deltaMinutes = round(dy / (48/60) / 15) * 15`; `move` mode shifts both bounds clamped to the day, `resize` mode moves only `end` with a 15-minute floor. A `moved` flag set past 3px of travel distinguishes a drag from a click. While dragging: `z-index: 30`, `brightness(1.35)`, lifted shadow. On release, commit and float `START → END`. A `9px` bottom strip with an `18×2px` white-`.35` handle is the resize target (`cursor: ns-resize`), and it must stop propagation so it doesn't start a move.

This mirrors the existing `TimeGrid` logic — the geometry and snapping are the same, so the work is restyling plus the drag-state visual feedback and the float.

**Now-line** — only on today's column: `top = (hours*60 + minutes)/60 * 48`, an `8px` `#f87171` dot at `margin-left: -4px` running `j-nowpulse`, then a `1px` line at `.8` opacity. `z-index: 20`, `pointer-events: none`. Refresh the clock on a 60s interval.

**Month view** — 7-column grid, cells `min-height: 104px` with `1px #1c1e24` right and bottom borders, `j-evt` entrance staggered `12ms`. Today's cell `rgba(251,146,60,.08)` with `#fdba74` numeral; out-of-month cells `#101115` with `#3f4250`. Up to three event chips per cell: `4px` square + truncated title in Geist 400 · 10px, background the category color at `1a`, hover `translateX(2px)`.

---

## Screen 5 — Weekly Review (`app/review/page.tsx`)

Source: `design_files/Review Arcade.dc.html`. Max-width `760px`. Keep the `?week=` param.

Header: eyebrow, week range as `JUL 20 – 26` uppercased (omit the second month when both dates share one), and a Prev / This week / Next navigator.

**Auto-insight chips** — two read-only chips computed from the week's data: "MOST PUSHED · {PILLAR} · {N}H" in blue, "NEGLECTED · {PILLAR} · {N}H" in amber. Each `1px` tinted border, `4px` radius, a `5px` glowing square, mono 600 · 10px uppercase.

**Hours chart** — a `130px`-tall flex row of five columns, `gap: 10px`. Each column bottom-aligns: hours label in mono 500 · 10px `#c7cad2`, then the bar (`width: 100%`, radius `3px 3px 0 0`, `height = max(4, hours/max * 86)px`, pillar color, `0 0 12px <color>` when ≥ 2h, width/height transitioning `.8s` settle), then the pillar name in mono 400 · 9px uppercase with `min-height: 22px` so baselines align.

**Prompts** — pushed and neglected pillar pickers side by side (2-column grid, `gap: 18px`) using the same pill pattern; then two textarea cards (accomplishments, bottleneck) each with a live `{n} chars` counter that turns `#4ade80` once non-empty; then next week's primary and secondary pickers, where secondary excludes the chosen primary.

**Save row** — primary "SAVE REVIEW" button, then a `6px` progress track filling to `answered/6`, colored `#6b7080` under 3, `#fb923c` from 3, `#4ade80` at 6, with a matching glow; then `{n}/6` in mono 500 · 10px. `answered` counts the six filled fields (both pillars, both texts trimmed, both next-week pillars).

Saving pops a bordered green toast above the button — a `13px` check icon drawing via `j-check` plus "REVIEW SAVED · +12 XP" — and fires confetti. Any subsequent edit clears the saved state.

---

## Screen 6 — Networking (`app/networking/page.tsx`)

Source: `design_files/Networking Arcade.dc.html`. Max-width `880px`. Replaces the candidate list and `CandidateDrawer` with inline cards.

Header: eyebrow, `{n} CANDIDATES`, the existing reassurance copy ("nothing is ever sent automatically"), and a cyan "FIND PEOPLE" button — cyan, not orange, because this is a research action.

**Researching state** — while the search runs, a cyan panel (`1px rgba(34,211,238,.35)` on `rgba(34,211,238,.06)`) reads "Searching public sources and drafting outreach — nothing is sent" with a `28%`-wide cyan gradient running `j-scan` on a 1.4s linear infinite loop. The button label becomes "Researching…" and is inert.

**Tabs** — New candidates, Ready to send, Follow-ups due, Contacted, Replies. Each is a bordered button with a live count badge that pops on change (`key`). Active takes the primary treatment with a `rgba(251,146,60,.25)` badge. Groupings: `new` = PENDING, `approved` = APPROVED, `followups` = CONTACTED with `contactedDays >= 5`, `contacted` = CONTACTED, `replied` = REPLIED.

**Candidate cards** — above each card, a link row to the parent application: bold company, dim role, a priority badge, and an `ArrowUpRight`. The card itself (`#191b20`, `1px #2a2c33`, radius `6px`, padding `18px`, hover `translateY(-2px)` + `#4b5060`) contains:

- Name in Geist 600 · 15px, next to a status badge (token trio, pops on change)
- Current role · company in Geist 400 · 12px `#8b90a0`
- Right-aligned score in mono 600 · 24px — `#4ade80` at ≥ 85, `#fb923c` at ≥ 70, else `#8b90a0` — with a `66`-alpha text-shadow of the same color, and the category label beneath
- A `5px` confidence meter filling to `confidence * 100`% in the score color with a `0 0 9px` glow, labelled "CONFIDENCE {n}%"
- Summary and a "Why:" line in Geist 400 · 13px/1.65
- Source chips (`1px #2a2c33` on `#0f1013`, `ArrowUpRight` + label, hover lightens)
- The draft note in an inset well with a Copy button that switches to "Copied" in `#4ade80` for 1.5s
- Five action buttons — Approve (green-tinted border), Contacted, Replied (neutral), Reject, Block (red-tinted). The current status is highlighted in primary. Setting a status floats the new status name and, since tabs are derived from status, re-files the card.

Cards enter with `j-card` staggered `60ms`. Empty state: "NOTHING HERE RIGHT NOW", `64px` padding, mono 400 · 11px · `.12em`.

Keep the guarantee that nothing sends automatically — every state change is an explicit click, and "Copy" only writes to the clipboard.

---

## State

Nothing new server-side. All animation state is ephemeral and client-only; put it in a shared hook rather than duplicating it per screen.

| State | Shape | Notes |
|---|---|---|
| `fx` | `{id, label}[]` | Floating texts; each self-removes after ~1.4s |
| `confetti` | `{id, bg, dx, dy}[]` | Cleared after 1.3s |
| `levelUp` / `offerFlash` / `weekDone` / `streakFx` | boolean | Set true, cleared on a timer (1.7–2.1s) |
| `xpDisplay` | number | Tweened separately from the true XP value |
| `moved` | `id \| null` | Drives the row-flash overlay (~1s) |
| `copied` | `id \| null` | Copy-button feedback (1.5s) |
| `drag` | `{id, mode, pointerId, y0, s0, e0, start, end, moved}` | Planner drag; commit on pointer-up |
| `hover` | `{day, minute} \| null` | Planner ghost slot |
| `researching` | boolean | Networking scan state |

Clear every timer and interval in cleanup — the design files use `componentWillUnmount`; in hooks, return the teardown from `useEffect`.

Because reward animations fire on user action, **all mutations should be optimistic**: update local state and animate immediately, then reconcile with the API response. A reward that waits on a round-trip loses the entire effect.

## Tweakable preferences

The prototypes expose three, worth keeping as user settings:

- `motionSpeed` — `0.4`–`2.0`, writes `--jspeed` on `documentElement`; every duration divides by it
- `confetti` — boolean; particle bursts are the first thing to disable
- `autoDemo` — prototype-only, don't ship

## Assets

No image assets. All icons are `lucide-react`, already a dependency: `LayoutDashboard`, `Table2`, `Users`, `NotebookPen`, `CalendarDays`, `ClipboardList`, `Flame`, `Target`, `ArrowUpRight`, `AlertTriangle`/`TriangleAlert`, `CalendarPlus`, `Plus`, `Trash2`, `Search`, `ChevronLeft`, `ChevronRight`, `Check`, `Copy`, `Waves`.

Icons render at `13–15px` in chrome, `20–32px` for the flame. Stroke width `2`, round caps and joins.

The single emoji use is the three day-rating faces (😕 🙂 😄), matching `DAY_RATING_OPTIONS` in the existing code.

## Files

In `design_files/`:

| File | Screen |
|---|---|
| `Dashboard Arcade.dc.html` | Dashboard — the reference for the whole system |
| `Applications Arcade.dc.html` | Applications table + Sankey flow |
| `Ledger Arcade.dc.html` | Ledger |
| `Planner Arcade.dc.html` | Planner (day/week/month, drag) |
| `Review Arcade.dc.html` | Weekly review |
| `Networking Arcade.dc.html` | Networking inbox |
| `Dashboard Current.dc.html` | Faithful recreation of the *existing* light dashboard — the before |
| `Dashboard Juiced.dc.html` | Three explored directions side by side; `1c` became the arcade style |
| `support.js` | Design-tool runtime. Reference only — do not port. |

Read the `class Component extends DCLogic` block at the bottom of each file for exact data shapes, color maps, and animation timings. Open any file directly in a browser to see it run.
