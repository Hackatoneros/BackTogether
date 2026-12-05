---
name: BackTogether showcase
description: The project page as one Swiss 1:25 000 map sheet of the search.
colors:
  map-paper: "#f8f8f4"
  map-paper-deep: "#ebebe3"
  ink: "#1b1b18"
  ink-soft: "#4d4b44"
  rule: "#cfcdc0"
  contour: "#b8865a"
  contour-ink: "#81552c"
  water: "#5e98c2"
  water-ink: "#2b6892"
  forest: "#cfddb6"
  survey-red: "#c42b25"
  night: "#12152b"
  night-panel: "#1b1f3b"
  dawn: "#f5f4ef"
  dawn-soft: "#c9cbe0"
  tech-lavender: "#9aa3d8"
  corona-gold: "#f2b33d"
typography:
  display:
    fontFamily: "Sora, Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "min(4rem, 12.2cqi)"
    fontWeight: 700
    lineHeight: 0.92
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Sora, Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.8rem, 4.4vw, 3.4rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Sora, Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.82rem"
    fontWeight: 600
    letterSpacing: "0.12em"
rounded:
  print: "2px"
spacing:
  xs: "0.6rem"
  sm: "1rem"
  md: "1.5rem"
  lg: "3rem"
  section: "clamp(4.5rem, 10vw, 8rem)"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.map-paper}"
    rounded: "{rounded.print}"
    padding: "0.55rem 1.1rem"
    height: "2.75rem"
  button-primary-hover:
    backgroundColor: "{colors.survey-red}"
    textColor: "{colors.map-paper}"
  button-secondary:
    backgroundColor: "{colors.map-paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.print}"
    padding: "0.55rem 1.1rem"
    height: "2.75rem"
  inset:
    backgroundColor: "{colors.map-paper}"
    textColor: "{colors.ink}"
    rounded: "0px"
---

# Design System: BackTogether showcase

## Overview

**Creative North Star: "One map sheet of the search."**

The showcase is a single Swiss national-map sheet. The first viewport is the valley in relief
and contour, with the sports hall marked "A" and drawn large in Detail A, where the mission plays
on one clock. Every other section is a part of the sheet: insets (the demo), the legend (how it
works), an elevation profile (why two robots), a sheet index (the pitch deck), technical notes,
figure plates (photos), the imprint (team and acknowledgements).

**Key Characteristics:**
- Map paper, black ink, brown contours, lake blue, forest green; one survey red for search and finding.
- Framed insets with a labelled head bar ("Detail A · …") instead of cards.
- Hairline rules divide content; no floating rounded boxes.
- Motion is linework drawing on, like a plotter; nothing else moves.

## Themes

Day is the default sheet. A switch in the sheet head ("Night map") turns the same sheet to the
brand's night palette; the choice is stored on the device (`localStorage` key `bt-theme`) and
applied before first paint. Every colour is a custom property in `:root`, overridden in
`:root[data-theme="night"]`; components use role tokens (`--tech`, `--family`, `--crowd`,
`--block`, `--frame`, `--shadow`) rather than raw values. The night relief and contours are
separate files (`relief-night.webp`, `contours-night.svg`) and load only when night is first
shown.

**Night palette (from the brand brief):** Night `#12152b` ground, Night Panel `#1b1f3b`, Dawn
`#f5f4ef` text, Dawn Soft `#c9cbe0` secondary text, Tech Lavender `#9aa3d8` for the machines
(drone route, coverage, contours), Corona Gold `#f2b33d` for the family and the find (phone,
call, the child, the hall, focus and selection). Gold takes the place of survey red.

## Colors

### Primary
- **Survey Red** (`#c42b25`): the drone's route, coverage, the found child, current state,
  hover, focus and selection. Never decoration, never more than one red thing per idea.

### Secondary
- **Water Ink** (`#2b6892`) and **Water** (`#5e98c2`): rivers, lakes and the family's link
  (photo sent, call open).

### Neutral
- **Map Paper** (`#f8f8f4`) ground, **Map Paper Deep** (`#ebebe3`) for the profile plate and
  hovers, **Ink** (`#1b1b18`) for text, walls, robot and frames, **Ink Soft** (`#4d4b44`) for
  secondary text, **Rule** (`#cfcdc0`) for hairlines, **Contour** / **Contour Ink** for
  contour lines and spec lines, **Forest** (`#cfddb6`) only in the relief.

### Named Rules
**The One Red Rule.** Red marks the search and what it found. If it is not the search, the find
or the current state, it is ink.

## Typography

Sora (the brand's display face, self-hosted variable 100–800) at 700 for the title, section
and entry headings, the wordmark, team names and the privacy line. Everything else is Archivo,
self-hosted variable (weight 100–900, width 62–125%), where width is the voice switch:
- Normal width: body.
- Narrow (72%), spaced caps: place-name labels, nav, inset heads, figure numbers, spec lines.
- Italic: water names, inset notes, figure captions.

Numerals are tabular everywhere (coordinates, slide numbers, scale bars).

### Hierarchy
- Display: the title, clamp(2.4rem, 4.1vw, 4rem).
- Headline: section heads, clamp(1.8rem, 4.4vw, 3.6rem), with a one-line standfirst beside them.
- Title: entry heads 1.15–1.2rem 700.
- Body 1.0625rem / 1.6, measure under 60ch.
- Label 0.8–0.85rem narrow caps.

## Layout

Page width min(1280px, 100% − 2 × gutter). Section heads sit on a 5/7 split above a 1px ink
rule. Content runs in 2 or 3 hairline-divided columns (legend, notes, credits, sources) that
collapse to one under 900px. Sections are separated by clamp(4.5rem, 10vw, 8rem).

## Elevation & Depth

Flat print. Frames are 1.5px ink borders. Only the hero's cartouche and Detail A, which float
over the relief, carry a soft drop shadow (`0 30px 60px -30px rgba(27,27,24,.5)`).

## Shapes

Square corners. Buttons take a 2px print radius; frames take none.

## Components

### Buttons
Rectangular printed labels: 1.5px ink border, 2.75rem tall. Primary fills ink and turns red on
hover; secondary is paper and turns its border and text red on hover.

### Inset
A framed detail: ink border, a head bar in narrow caps with "Detail X" in red and an italic
note on the right, then the content.

### Navigation
Sticky sheet head: the eclipse mark and the wordmark in Sora 700, narrow spaced-caps links,
coordinates, and the day/night switch (a 1px framed label with a half-disc icon, `aria-pressed`;
it inverts when night is on). Under 640px the wordmark and the switch show only their icons.

### Mission scrubber (signature)
Detail A plus the legend: a play/pause button, a range input and six legend buttons drive one
time value; the current step inverts to ink. With reduced motion the finished mission shows.

## Do's and Don'ts

- Do author map material (relief, contours, symbols) as real geometry; label synthetic data.
- Do keep claims to PRODUCT.md's evidence.
- Don't use cards, eyebrows above headings, gradients or glows.
- Don't add a second accent colour within a theme: red by day, gold by night; lavender is the
  night's tech colour, not an accent.
- Don't recolour the eclipse mark: gold ring and spark, night-blue moon, in both themes.
