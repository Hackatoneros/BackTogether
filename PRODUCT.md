# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The showcase site (`site/`, served at the GitHub Pages root) is the team's project page for the
Leukerbad Robotics Hackathon 2026. Its readers are the organiser EIII (who will feature the project
on its official website), the jury, and anyone arriving from EIII's site, LinkedIn or the repo:
people evaluating what six students built in three days. The parents' app (`web/`, served at
`/app`) has a different user, a parent in panic, and is out of scope for the showcase.

## Product Purpose

BackTogether reunites a lost child (later: older relatives, people with disabilities) with their
family in a crowded place. A parent sends the child's name and photos from a phone web page; a
drone searches from the air and recognises that one child; a ground robot drives to them, talks
with them and opens a video call with the parent until the family arrives.

The showcase succeeds when a visitor understands the mechanism in seconds and can reach every
material EIII asked for.

## Positioning

Two robots that each do what the other cannot: the drone is fast and sees from above but lasts
minutes; the ground robot is slow but stays, talks and holds a video call. The drone takes
off in front of the robot and lands back on it. It looks only for the one person a family asks
for, using only the family's photos, offline: no crowd surveillance.

## Operating Context

Built and shown live with real robots at the hackathon (track Resilient & Safe City). Hardware:
HoverAir X1 drone (Zero Zero Robotics), closed with no SDK, reverse-engineered into our own Python
SDK; Bobac3 ground robot (Reinovo) running ROS. Team: six students from Comillas ICAI and IE
University.

## Capabilities and Constraints

- Static site, no build step, relative paths; deployed by `.github/workflows/pages.yml`
  (`site/` at the root, `web/` at `/app`). `scripts/check_web.py` must pass in CI.
- Required content (EIII brief): pitch deck slides, demo video, photos of project and team, all
  team member names with LinkedIn, technical docs and GitHub links, an Acknowledgements section
  thanking EIII for the support (hardware/software) and the hardware manufacturers (Zero Zero
  Robotics, Reinovo).
- Must keep links to `app/` and `backtogether-pitch.pdf`.

## Brand Commitments

- Name spelled **BackTogether**, one word. Never "Find My Child" (old working title).
- Tagline: *Whoever you came with, we bring you back together.* Short promise: *Found fast from
  the air, cared for on the ground.*
- Tone: calm, warm, trustworthy. No fear selling, alarms, emoji, mascots, smiling robot faces or
  surveillance language (tracking, monitoring, watching).
- Existing identity (eclipse "diamond ring" logo, night blue + corona gold) is negotiable for this
  site, per the user: inspiration, not a constraint.

## Evidence on Hand

- Demo video: https://youtu.be/EdFg0o63MuE
- Pitch deck: `site/img/slides/slide-01..18.webp`, `site/backtogether-pitch.pdf`
- Photos: `site/img/team-demo.jpg`, `team-night.jpg`, `drone-build.jpg`, `robot-setup.jpg`,
  `team-selfie.jpg`; EIII logo `site/img/eiii-logo-white.png`
- Logos: `startup/02-brand/logos/`
- Simulator result: 100% coverage of a 30 × 20 m hall in about 11 minutes, no wall hits.
- Face matching: YuNet + SFace, about 60 ms per frame on a laptop CPU.
- Never claim: customers or pilots, a measured real-world "found in X minutes", pets (not built).

## Product Principles

1. Show the mechanism working, not adjectives about it.
2. Honest about what is real today; the future is labelled as future.
3. The reunion is the hero, the technology is the proof.
4. Privacy is part of the design, said plainly.
