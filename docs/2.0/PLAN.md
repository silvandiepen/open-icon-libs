# Open Icon 2.0

Sil's direction, 2027-01-01: make the product smarter, easier to use and much larger, with everything
1.x could do and more. Ready to animate, easy to animate, variable in width and extendible. Any icon
may be redrawn, in the same style. 2.0 may break 1.x; [Moving from 1.x](MIGRATING.md) lists what
breaks. It gets a new website.

Published 1.x versions stay on npm as they are. 2.0 prereleases use `2.0.0-beta.*` and the `beta`
tag. Publishing and deploying need Sil's approval each time.

## What we start from

- 1,125 icons, drawn by Sil: a 72-unit grid, 4-unit lines, black for the main line, red for the
  accent and the fill area. [Stroke rules](STROKE-RULES.md) describes the style; 2.0 keeps it.
- 15 icons exist in up to four fixed sizes or weights (`add-s`, `add-m`, `add-l`, `add-fat`), 55 files
  in all. Variable width makes most of those unnecessary.
- Roughly 240 icons are a sign inside a frame: 40 files, 37 notes, 30 folders, 27 buttons, 25 boards,
  20 circled, 16 squared and more. They are drawn one by one, so most combinations don't exist.
- 159 icons end in a number (`tree-2`) that says nothing about the drawing.
- Common needs are hard to find or absent. No name contains battery, bookmark, database, filter,
  gift, keyboard, pencil, refresh, truck or trophy, among others.
- No animation support, and lines fill in when dense icons get heavier.

## One source, everything else follows

Each icon becomes one record: the drawing, its named parts, and what it means. Packages, website,
search, animation and composition all read that record, and checks run on it.

| Part of the record | Used for |
| --- | --- |
| Name, description, synonyms, category | Search, documentation, AI tools |
| Named parts, such as `bell` and `clapper` | Animation and composition |
| Roles: main line, accent, fill | Colour |
| Width range and what to simplify when heavy or small | Variable width |
| Anchor for a sign, and which signs fit | Composition |
| Review state | Only approved drawings are released |

Names are plain and say what you see: `bell`, `bell-off`, `folder-plus`. No category prefix, no size
suffix, no numbers. A variant gets a word: `tree-pine`, not `tree-2`.

## Pillars

### 1. Variable width

- Any width from thin to heavy through one setting, and it can be animated.
- Every icon stays readable across its whole range. Dense icons drop detail instead of filling in.
- At small sizes the icon can adjust its own line, so 16 px and 64 px both look right.
- Caps, joins, main line, accent and fill stay adjustable, as in 1.x.

### 2. Motion

- Static by default. An icon that doesn't move ships no animation code.
- Presets that work on any icon, because every icon is made of lines: draw, pulse, spin, bounce, shake.
- Motion made for one icon, using its parts: the bell rings, the bin opens, the lock closes.
- State changes between related icons: play to pause, menu to close, eye to eye-off.
- One prop to start: on load, hover, click, or while something is busy. It respects reduced motion.

### 3. Composition

- Put a sign on a base: `folder` with `plus`, `bell` with `off`. The result is a normal icon.
- Only combinations that stay readable are offered.
- It replaces most of the hand-made frames and makes many more combinations possible.

### 4. Extendible

- Add your own SVGs next to the library. They get the same width, colour, motion, types and search.
- A command checks an SVG against the rules and says what to fix.
- Themes set defaults once for a whole app.

### 5. Easy to use, and smarter

- Vue, React, Angular, web components, plain SVG and the Vite plugin stay. The same props everywhere.
- Import one icon and get one icon. Names autocomplete, and a wrong name suggests the right one.
- Search by meaning: "delete" finds the bin.
- Guidance per icon: what it is for, what people confuse it with, and when it needs a label.
- An MCP server, so AI tools can find and place the right icon.
- A command that replaces 1.x names with their 2.0 names and reports what it can't.

### 6. A much larger library

- First the gaps in everyday interface icons, then depth per subject: commerce, health, education,
  tools, food, devices, travel and nature.
- New and redrawn icons go to Sil in batches. Nothing is released without that approval.

### 7. New website

- Built new in `apps/site`, replacing the current one when it is better in every respect.
- Finding, adjusting and copying an icon takes seconds: live width, colour, size and motion, then copy
  for your framework or export SVG, PNG or an animated file.
- A composer, a guide to using icons well, documentation with working examples, and an updated look.

## Order of work

| Step | Result | Done when |
| --- | --- | --- |
| 1. Foundation | Stroke rules, settings that work on every icon | Merged into `2.0` |
| 2. Icon record | The record above, its checks, and generated packages, for 50 icons | Real Vue and React apps use it, and importing one icon includes no others |
| 3. Variable width | Width range and detail levels on those 50 | Readable at 16, 20, 24 and 32 px over the whole range |
| 4. Motion | Presets, part motion and three state changes | Works in every framework, with reduced motion and server rendering |
| 5. Composition | The engine and three families | Approved by Sil at every size |
| 6. Website | Search, icon page, playground, composer, guides | Checked on phone and desktop, in Chromium, Firefox and WebKit |
| 7. Extend | Own icons, themes, the check command, MCP server, 1.x converter | A new user adds an icon by following the guide alone |
| 8. Library | Redraw, rename and grow in batches, alongside steps 3 to 7 | Each batch approved by Sil |
| 9. Beta and release | `2.0.0-beta`, feedback, then 2.0.0 | Sil approves each publish |

The first 50 icons go through steps 2 to 5 before the rest follow, so mistakes in the system stay cheap.

## Rules for every step

- A change that breaks 1.x adds a line to [Moving from 1.x](MIGRATING.md) in the same pull request.
- Review at 16, 20, 24 and 32 px, light and dark, across the width range.
- Measure built apps with 1, 10 and 50 icons; check that no unrelated icon is included.
- Install the packed packages in clean apps: Vue with Vite, Nuxt, React with Vite, Next, Angular and
  plain HTML.
- Check repeated icons on one page, server rendering, wrong names and accessibility labels.
- Transforming an SVG is not sanitising it. Validate icons that come from outside.
