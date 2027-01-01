# Stroke rules

How Open Icon 1.x is drawn, measured from its 1,125 source SVGs, and what a composed icon has to
respect to look like it belongs. Rules marked **proposed** are new and need approval; everything
else describes the existing catalog.

The reference sheet is [`baselines/v1.html`](baselines/v1.html), captured at
[1×](baselines/v1@1x.png) and [2×](baselines/v1@2x.png). Its icons are listed in
[`scripts/baselines/references.json`](../../scripts/baselines/references.json).

## Grid

- The viewBox is `0 0 72 72`.
- Pilot coordinates mostly sit on multiples of 4.5 units. That is exactly 1 CSS px at 16 px and
  1.5 px at 24 px, so keep new anchors and straight edges on it. At 20 px it is 1.25 px and edges
  soften; that is accepted.

## Strokes

| Property | In the sources | Rule |
| --- | --- | --- |
| Width | 4 on 4,311 of 4,499 stroked shapes | Author primary and accent lines at 4 |
| Other widths | 6 (108), 8 (49), 2 (26), 12 (2), 5 (1), unset (2) | 2, 6 and 12 are optical exceptions; don't add 5 or 8 |
| Cap | Unset (butt) on 72%, round on 23%, square on 5% | Keep what the source has; don't normalise |
| Join | Unset (miter) on 68%, round on 31%, bevel on 8 shapes | Keep what the source has. In 2.0, sharp corners are rounded, see below |

Dots are zero-length lines. They keep their own cap whatever the line cap setting is, because the cap
is all that shows.

A source width of 4 renders at **5** by default, through `--icon-stroke-width`. The other tokens
scale with it. The heavier setting used for 2.0 reviews is **6**, chosen by Sil; the site's own
control goes up to 8.

| Weight | 16 px | 20 px | 24 px |
| --- | --- | --- | --- |
| 5 | 1.11 px | 1.39 px | 1.67 px |
| 6 | 1.33 px | 1.67 px | 2 px |

Cap and join matter in composition: a butt-capped line ends exactly at its endpoint, a round or
square cap adds half the stroke width.

### Sharp corners

**Proposed.** The point of a miter join grows with the line width: at 45° it reaches 2.6 half widths
past the corner. So in 2.0 a miter corner sharper than 60° that sticks out of its shape gets a round
tip. A sharp notch into a closed shape, as the mouth of `arcade-muncher`, stays sharp (chosen by Sil),
and so does every other corner. The records do this; the sources and 1.x don't change.

- A shape whose corners are all that sharp gets a round join.
- A shape that also has wider corners keeps its miter join. Only the sharp corners are turned, in a
  curve that starts 1 unit before the corner.
- Where the point is what the icon means, as on the `angle-*` icons and `tree-pine`, or a small solid shape would turn
  into a blob, as the arrows of `text-indent` and `text-outdent`, write `stroke-linejoin: miter` on the
  shape. It then stays as drawn.

### Heavy lines

At weight 8, 406 of the 1,125 icons lose an opening or get very tight. A source can say how a shape
adapts, on the shape itself or on a group:

| Attribute | Effect |
| --- | --- |
| `data-max="4"` | The line stops growing at weight 4. For small details inside a heavier outline |
| `data-until="7"` | Shown below weight 7 |
| `data-from="7"` | Shown from weight 7. With `data-until`, a simpler drawing takes over |

Try `data-max` first. Small details inside an outline (a sign in a file or a circle, lines of text, rows of
dots) get `data-max="5"` and then look as at the default weight while the outline gets heavier. A drawing
that is fine detail all over, such as `bicycle` or `cutlery`, gets `data-max="6"` on every line.

A complete simpler drawing goes in `catalog/heavy/<icon name>.svg`, as a normal source SVG. It takes over
from weight 7, or from the `data-from` on its `svg` element, and shapes that are the same in both are drawn once. Sil chose this for the SIM card and
the shopping cart on 2027-01-01.

The limits follow the chosen weight, in plain CSS, so they also work when it changes on the page. They
follow `--icon-stroke-width`; `data-max` on an accent line follows the accent weight. Until 1.x output is
gone, don't use `data-from` in `icons-src`: 1.x ignores it and would draw both versions.

### Dashed and dotted lines

A source can use `stroke-dasharray`, as pairs of a dash and a gap. Flat (butt) dashes look the same
at every width. Round and square caps grow into the gaps, so such a line needs a `data-max` that is
smaller than the smallest gap, for example dots 5.92 apart with `data-max="4"`. A dashed line keeps
its own cap, and fades in instead of being drawn in by the `draw` motion.

## Padding

Space between the painted edge and the viewBox at weight 5, in units. Going to weight 6 takes half
a unit from each side that a stroke runs along. Every value is in
[`baselines/bounds.json`](baselines/bounds.json).

| Icon | Left | Top | Right | Bottom |
| --- | --- | --- | --- | --- |
| folder | 11 | 11 | 11 | 11 |
| file | 11 | 6.5 | 11 | 6.5 |
| alarm-bell | 13.8 | 11 | 13.8 | 11 |
| lock | 13.3 | 8.8 | 13.3 | 8.8 |
| calendar | 6.5 | 6.5 | 6.5 | 6.5 |
| add-m | 18 | 18 | 18 | 18 |

The tightest padding is 6.5 at weight 5 and 6 at weight 6. Keep composed icons at 6 units or more at
weight 6 (**proposed**), so nothing clips.

## Editable paths and fills

- Keep lines as stroked paths in the source. Never commit an outlined stroke.
- Black is the primary line, red the accent line, red at 50% the fill area, white the secondary fill.
  The fill area is transparent by default, so an icon must read without it.
- An intentional fill is a shape that would lose its meaning as an outline, such as a dot. Prefer a
  zero-length line with a round cap for dots, as the calendar does: it scales with the weight.
- Outline strokes only in an export, for tools that can't render strokes. An outlined export loses
  the weight, cap and join settings, and is never an input to composition.

## Modifiers

Sil decided on 2027-01-01: a modifier sits **on a corner and cuts the outline** of the base. 1.x draws
it inside the base instead, for example in folder-add, so composed icons deliberately look different.

- **Anchor** is the centre of the modifier in base units. Start at the bottom right corner of the base
  and tune per pair (**proposed**).
- **Scale:** start at 0.5, which makes the plus 18 units wide, as in folder-add (**proposed**).
- **Weight:** after scaling, the modifier's stroke must equal the base's. At scale `s`, draw it at
  `weight / s`.
- **Clearance:** interrupt the base so that 4.5 units, 1 px at 16 px, stay clear around the modifier's
  painted edge at weight 6 (**proposed**). Cut the base only, never the modifier, and never cover the
  line with a background-coloured patch.
- Cut accent lines and fills along with the outline.
- A slash, as in bell-off, crosses the whole base and cuts it with the same clearance.

The pilot tests the proposed values. Sil approves them there.

### How composition is built

`open-icon/combine` follows the rules above, with these choices. Sil approves them from the contact sheet.

- The sign's **outer corner** is placed, not its centre: 6 units from the edge of the viewBox, so small and
  large signs line up. Narrow signs claim the width of a wider one, so an upright line does not read as part
  of the base's side.
- Clear space is `2 + 0.4 × width` units from the sign's outline: 4.4 at weight 6. The cut follows the outline
  of the heart, star, lock, search and pencil, and rounds the inner corner for the other signs.
- Closed signs and arrows stop growing at weight 6, as `data-max` does in a source, so their openings stay.
- A sign's size is written into its coordinates, so a CSS `transform` on a shape can't move it.
- Where the standard place leaves a spike or a stub on a base, `combine.ts` says what differs: another corner
  or place, a smaller sign, a shape left whole, a level line the cut stops at, or a detail that goes, in the
  light and the heavy drawing (a bar of the trash, the last bar of a chart, a SIM card's chip).
- The slash runs like the one in `eye-off`, from the top right. Its clear space is on its lower side only: a piece
  of the drawing on the upper side stays joined to the slash, so no crumbs float. Drawings that run along it,
  such as `ruler` or `stairs`, and `file` for its folded corner, get the slash from the top left.
- A dot that a sign or the slash would clip is shown only at the widths that leave it whole.

The cut is a CSS `clip-path: polygon()` with `view-box`, whose corners are calculated from
`--icon-stroke-width`. Rejected:

| Candidate | Why not |
| --- | --- |
| `clip-path: path()` | Takes no `calc()` or variables, so the gap can't follow the width |
| CSS mask from an image | An image can't read the page's variables |
| SVG `<mask>` with an id | In Chrome and Firefox the cut broke when the first copy on the page was `display: none`; ids must also match between server and browser |
| Cutting the paths at build time | One gap for all widths, and code to split curves |

## What v1 shows at small sizes

- `calendar` is too dense at weight 6, and at 16 px on a 1× display its dots already merge at weight 5.
  It is a baseline, not an example to follow.
- `file-text` has 3 units left between its lines at weight 6, 0.67 px at 16 px. Don't use it as a base.
- The other references read at all sizes and both weights.

## Not usable stroke-first

These have no stroke at all and need a redraw before they can be composed:

- `misc`: furniture-couch 3, measure-tools
- `special-characters`: dice-1 to dice-9, digit-digital-1 to digit-digital-9, digit-digtal-0, and the
  eight uncircled two-dots and three-dots icons
- `ui`: accessibility-person, dashboard, icon_globe
- `weather`: icon_lightning-flash-2

Another 16 mix strokes with black filled parts. Check each before using it as a base: wifi-3,
barbecue, accessibility-person-circled, airport-transfer, airport-transfer-2, car, car-parking,
car-parking-indoor, car-parking-outside, fire-flame, no-smoking, no-smoking-circled, rental-car,
smoking, taxi and taxi-stop.

## Updating the baseline

```bash
npm run build:baselines     # rewrite the sheet
npm run capture:baselines   # also recapture the images and bounds; needs Chrome (CHROME_PATH)
npm run test:baselines      # fails when v1 output no longer matches the sheet
```

A changed baseline is a visual change: review the new capture at actual size before committing it.
An approved exception goes in `deviations` in `references.json` and is listed under the sheet.
