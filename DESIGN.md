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

### Live the search (signature)
The way in is a map label: a dark label with a red play disc ("Live the search · You are the
parent"), led by a 1.5px ink line to a red ring that keeps drawing itself round hall A. JS places
it in the free ground between the hero's panels and hides it where there is none (and under
900px); the title block's button, with a play icon, opens the same thing. Either one opens the
mission from the parent's side, in a full-screen
`<dialog>` (`experience.js`, sharing the plan's drawing with Detail A through `plan.js`):
1. The hero's map dives into hall A by animating the terrain's `viewBox` (vectors stay sharp).
2. An opening card, then the stage splits along one zigzag crack: the parent's phone on one
   side, the hall from above on the other (stacked under 900px, where the app fills the lower
   half with no bezel). The halves stand apart while the family is apart.
3. The parent fills the app (name, a sample photo; nothing is sent), the plan plays the sweep,
   match and drive, and the phone only shows what a parent really sees: "on it", then the
   notification. Joining the call closes the crack, edge into edge.
4. "Back together." holds for a moment, then the map pulls out while the whole scene shrinks
   into hall A, and the hero's panels fade back: you land on the page you left. Without the
   dive (hall off screen) the scene shrinks away to the centre; with reduced motion a "Back to
   the page" button closes it.
The lost child stands somewhere new each run (`randomChild()` in `plan.js`, across the blocks,
clear of the crowd); the drone's lanes, the robot's route, the call line and the coordinates
are laid out for that spot. Detail A keeps its fixed child.
The robot's route is planned, not drawn: a shortest path on a 4-unit grid that keeps the robot's
body clear of every person, table, block and wall, with its corners rounded. A child it cannot
reach is never picked.
The hall half is a small 3D model (`hall3d.js`, three.js r170 vendored in `vendor/three/`, MIT,
loaded with `import()` when someone points at a play button). The model is a paper-white floor, low walls,
the tables and blocks as extrusions, people as grey posts, under an orthographic camera tilted
into a slight isometric view that drifts a few degrees. The robot is modelled on the Bobac3 as
the team fitted it: a white base with a black lid and a red band, a box and a post, a landscape
screen with a webcam, and the cardboard pad, centred in front of the box, that the drone (a
caged HoverAir X1) lands on. The drone's camera sees a 6.4 m square (a faint pyramid down to
the floor), a little wider than the 6 m between lanes, so the passes leave no strip unseen.
Detail A on the page uses the same 3D hall (fetched as it nears the screen, drawn only while
on screen, recoloured with the theme); its hidden SVG keeps the box's shape and is the fallback. Both are
drawn about twice life size. When the robot reaches the child, the camera comes down and swings
behind the child to show the robot's screen, which lights up for the call. It reads from the same `plan.state(t)`
as the SVG, so the routes and timing match Detail A. Colours come from the CSS tokens, so the
night theme follows. The coverage is a flat accent ribbon, the robot's route an ink ribbon, the
drone's lanes a line in the air, and the "MATCH" label is HTML projected onto the child. Without
WebGL2, or if the module cannot load in 1.5s, the 2D plan stays. With reduced motion the camera
holds still.
The phone reproduces the parents' app (`web/`) as it is, night and gold with its own radii
(12px fields, pill buttons, a 2.6rem device); those values belong to the app, not to the sheet.
With reduced motion there is no dive and every step jumps to its end state.
**Through your own eyes** (`firstperson.js`, when WebGL2 is there and motion is allowed): the dive
ends at eye height just inside the hall, in a crowd of about 80 faceless figures (legs, torso,
head; one in six a child) that keep clear of the robot's and the parent's ways. The row of blocks
stands 2.4 m there, above your eyes, so the far side of the hall stays out of sight (on the map it
stays waist high). The camera runs on
rails, with no free look (the hall from above beside it is where to watch the search): it looks
round the hall, follows the drone and then the robot, never turning faster than 1 rad/s, and at the
call walks you through the crowd to your child along a path on the floor, chevrons in the family
colour flowing towards them. Your view fills the stage before and
after the search; while the drone searches the crack opens on the hall from above. The call on
the phone is the robot's camera, drawn live from the same scene. The pieces both 3D views share
(hall, crowd, Bobac, drone) live in `scene3d.js`; the crowd and the parent's walk come from
`plan.js`, so the two views always agree. Without it (reduced motion, no WebGL2) the split
screen and the hall from above run as before.

## Do's and Don'ts

- Do author map material (relief, contours, symbols) as real geometry; label synthetic data.
- Do keep claims to PRODUCT.md's evidence.
- Don't use cards, eyebrows above headings, gradients or glows.
- Don't add a second accent colour within a theme: red by day, gold by night; lavender is the
  night's tech colour, not an accent.
- Don't recolour the eclipse mark: gold ring and spark, night-blue moon, in both themes.
