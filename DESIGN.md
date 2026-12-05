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
  frame: "8px"
  inner: "4px"
spacing:
  xs: "0.6rem"
  sm: "1rem"
  md: "1.5rem"
  lg: "3rem"
  section: "clamp(5rem, 11vw, 9rem)"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.map-paper}"
    rounded: "{rounded.frame}"
    padding: "0.55rem 1.1rem"
    height: "2.75rem"
  button-primary-hover:
    backgroundColor: "{colors.survey-red}"
    textColor: "{colors.map-paper}"
  button-secondary:
    backgroundColor: "{colors.map-paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.frame}"
    padding: "0.55rem 1.1rem"
    height: "2.75rem"
  inset:
    backgroundColor: "{colors.map-paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.frame}"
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
- Hairline rules divide content; framed insets, never floating cards.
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
- Headings come in three tiers, so the sheet has an order of reading:
  - Poster: the why band only, clamp(2.4rem, 5.2vw, 4.5rem), tracking −0.04em.
  - Headline: the parts that show the product (demo, how it works, pitch, tech, photos),
    clamp(2.1rem, 4.2vw, 3.4rem), tracking −0.035em, beside a short standfirst.
  - Imprint: the back matter (team, code, thanks, class `part--imprint`), clamp(1.5rem, 2.2vw,
    1.9rem), set closer together like the credits block in a map's margin.
  Never give the back matter the weight of the product.
- Title: entry heads 1.15–1.2rem 700.
- Body 1.125rem / 1.6, measure under 60ch.
- Label 0.8–0.85rem narrow caps.

## Layout

Page width min(1280px, 100% − 2 × gutter). Section heads sit on a 7/4 split (heading, then the
standfirst, with a wide empty gutter between) above a 1.5px ink rule, and leave up to 4rem before
the content. Content runs in 2 or 3 hairline-divided columns (legend, notes, credits, sources)
with wide gutters, collapsing to one under 900px. Sections are separated by
clamp(5rem, 11vw, 9rem); the imprint parts after the team sit closer, clamp(3.5rem, 6vw, 5rem).
Air is part of the calm, so never tighten it to fit a screen.

**Rhythm.** Tight where things belong together, long where the reading turns: the margin data
sits close under the hero (it is the hero's margin); full section pauses between the parts that
show the product; the credits (team and press, code, thanks) close up into one block; then one
last long pause before the close, the brand line ("Whoever you came with, we bring you back
together.") with one action, and the colophon. The page ends on the promise, never on a list.

**The ink band.** One section, and only one (Why it matters), is a solid ink band bled to both
edges, with paper type; inside it the role tokens turn over (`--band*`), and the accent lifts to
`#ec5a4f` by day so it still reads on ink. Gold at night.

## Elevation & Depth

Flat print. Frames are 1.5px ink borders. Only the hero's cartouche and Detail A, which float
over the relief, carry a soft drop shadow (`0 30px 60px -30px rgba(27,27,24,.5)`).

## Shapes

Soft corners, one radius (`--radius`, 8px) for frames and buttons alike: insets, the cartouche, the
legend, the profile plate, every button and toggle. What sits inside a frame (the legend's rows,
the play button, videos and photos) takes half (`--radius-inner`, 4px), so inner corners nest
inside outer ones. Frames clip their content to the curve. Chosen by the team over square
corners and 4px; nothing goes rounder than 8px, and nothing becomes a pill.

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
Under 760px the links fold into the sheet index: an "Index" button in the head opens them as a
ruled list under it (a link, Escape or a tap outside closes it). On touch screens every control
in the head, the timeline and the legend is at least 2.75rem.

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

### Sections that move (one each, plotter linework, once when first on screen)
With reduced motion each shows its finished state; controls stay plain buttons and ranges.
- **How it works:** the six steps live only in the hero legend, which plays them on Detail A. This
  section opens on "Why two robots", then three entries for what the map leaves out (no app, only
  that child, someone stays). Say each thing once.
- **Why two robots:** the cross-section runs on one clock (`profile.js`): the drone takes off from
  the robot, sweeps, finds the child and lands back on the robot, which has driven there and stays
  until the family (family colour) arrives. Two lanes under it (drone in the tech colour, robot in
  ink) show who works when; a range drags the clock. No invented durations: only "minutes".
- **What we built** (`notes.js`): the simulator's sweep over 30 × 20 m, coverage counted cell by
  cell to 100% in about 11 min; the recognition steps light up in order and end on the one match
  (red); the privacy note carries a legend-style diagram of where the data goes (drone and phone
  into the laptop, one position out to the robot), whose links draw on. It claims only that the
  drone's video and the family's photos stay on the laptop.
- **Pitch deck:** an inset, "Detail C"; the 18-slide sheet index folds away behind "All slides".
- **Team:** the imprint inset, names in Sora with LinkedIn.
The call is the family's link, not the search: its phone icon takes `--family` (water by day,
gold by night), never red.

### The sheet carried to its foot (second half)
The map world does not stop after the tech notes; it is carried by sheet details, not decoration:
- **Grid eastings:** the rule under the heads of pitch, photos, team, code and thanks carries a
  tick and its easting (E 7°37′40″ … E 7°38′20″), read further east as the page goes down, like
  crossing a sheet. Narrow caps, contour ink, 0.75rem.
- **Route on hover:** the code links and the team's LinkedIn links draw a red route under them on
  hover or focus, ending on the find ring, as the drone's route is drawn on Detail A. On touch
  they keep a plain underline.
- **Plate selection:** a photo under the pointer gets a red frame set off the image and its
  figure number in red.
- **Scale bar:** the colophon carries a 1:25 000 scale bar (0–1000 m) beside the north arrow.

### Margin data, why it matters, field record
- **Margin data** (after the hero): one ruled row of four figures, the track win first, Sora numbers with narrow-caps
  labels, like the data strip in a map's margin. Only figures we can stand behind; simulator
  figures say "simulator".
- **Why it matters** (`#why`, before the demo): one plain sentence as the heading ("Nothing is
  harder than losing someone you love in a crowd."), then three survey figures, each with its
  source line under them (SafeWise, 1,000 US parents, Oct 2021). Never an unsourced statistic.
  Beside them, "the same search, for anyone a family is looking for": rows labelled `Shown` (built
  and run live) or `Next` (not built), and a note saying so. Never pets.
- **Field record** (in the demo): four short silent clips of the real run, a 2 × 2 grid (one
  column on phones), each with a caption. They play muted only while on screen; with reduced
  motion they wait with controls. No smiling robot faces: blur the screen if it shows one.
- **Award and press:** the hero's imprint line opens with "Winner" in the accent. Under the team,
  a "Press" inset carries the pomona.media clipping as printed, beside one quoted sentence that
  describes the product correctly (the article calls the robot "a robot dog": never quote that).

## Do's and Don'ts

- Do author map material (relief, contours, symbols) as real geometry; label synthetic data.
- Do keep claims to PRODUCT.md's evidence.
- Don't use cards, eyebrows above headings, gradients or glows.
- Don't add a second accent colour within a theme: red by day, gold by night; lavender is the
  night's tech colour, not an accent.
- Don't recolour the eclipse mark: gold ring and spark, night-blue moon, in both themes.
