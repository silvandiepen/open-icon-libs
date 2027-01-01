# Stroke rules

How Open Icon 1.x is drawn, measured from its 1,125 source SVGs, and what a composed icon has to
respect to look like it belongs. Rules marked **proposed** are new and need approval; everything
else describes the existing catalog.

The reference sheet is [`baselines/v1.html`](baselines/v1.html), captured at
[1×](baselines/v1@1x.png) and [2×](baselines/v1@2x.png). Its icons are listed in
[`scripts/baselines/references.json`](../../scripts/baselines/references.json).

## Grid

- The viewBox is `0 0 72 72`. Five wheelchair, accessibility and dashboard icons differ and can't be a base
  or a modifier until they are corrected.
- Pilot coordinates mostly sit on multiples of 4.5 units. That is exactly 1 CSS px at 16 px and
  1.5 px at 24 px, so keep new anchors and straight edges on it. At 20 px it is 1.25 px and edges
  soften; that is accepted.

## Strokes

| Property | In the sources | Rule |
| --- | --- | --- |
| Width | 4 on 4,311 of 4,499 stroked shapes | Author primary and accent lines at 4 |
| Other widths | 6 (108), 8 (49), 2 (26), 12 (2), 5 (1), unset (2) | 2, 6 and 12 are optical exceptions; don't add 5 or 8 |
| Cap | Unset (butt) on 72%, round on 23%, square on 5% | Keep what the source has; don't normalise |
| Join | Unset (miter) on 68%, round on 31%, bevel on 8 shapes | Keep what the source has; don't normalise |

A source width of 4 renders at **5** by default, through `--icon-stroke-width`. The other tokens
scale with it. The heavier setting used for 2.0 reviews is **7** (**proposed**); the site's own
control goes up to 8.

| Weight | 16 px | 20 px | 24 px |
| --- | --- | --- | --- |
| 5 | 1.11 px | 1.39 px | 1.67 px |
| 7 | 1.56 px | 1.94 px | 2.33 px |

Cap and join matter in composition: a butt-capped line ends exactly at its endpoint, a round or
square cap adds half the stroke width.

## Padding

Space between the painted edge and the viewBox at weight 5, in units. Going to weight 7 takes one
more unit from each side that a stroke runs along. Every value is in
[`baselines/bounds.json`](baselines/bounds.json).

| Icon | Left | Top | Right | Bottom |
| --- | --- | --- | --- | --- |
| folder | 11 | 11 | 11 | 11 |
| file | 11 | 6.5 | 11 | 6.5 |
| alarm-bell | 13.8 | 11 | 13.8 | 11 |
| lock | 13.3 | 8.8 | 13.3 | 8.8 |
| calendar | 6.5 | 6.5 | 6.5 | 6.5 |
| add-m | 18 | 18 | 18 | 18 |

6.5 is the tightest static padding of the upright references. The paperplane reaches 5.9 at weight
7. Keep composed icons at 5.5 units or more at weight 7 (**proposed**), so nothing clips.

## Editable paths and fills

- Keep lines as stroked paths in the source. Never commit an outlined stroke.
- Black is the primary line, red the accent line, red at 50% the fill area, white the secondary fill.
  The fill area is transparent by default, so an icon must read without it.
- An intentional fill is a shape that would lose its meaning as an outline, such as a dot. Prefer a
  zero-length line with a round cap for dots, as the calendar does: it scales with the weight.
- Outline strokes only in an export, for tools that can't render strokes. An outlined export loses
  the weight, cap and join settings, and is never an input to composition.

## Modifiers

The hand-drawn variants already show how modifiers are placed: inside the base, not as a corner badge.

| Variant | Modifier source | Anchor (centre) | Scale |
| --- | --- | --- | --- |
| folder-add | add-m | 36, 40.5 | 0.5 |
| folder-check | check-m, redrawn | 36, 40.5 | about 0.57 |
| file-check | check-m, redrawn | 36, 45 | about 0.57 |

- **Anchor** is the centre of the modifier in base units. Start from the values above and tune per pair.
- **Weight:** after scaling, the modifier's stroke must equal the base's. At scale `s`, draw it at
  `weight / s`.
- **Inside a base** (**proposed**): keep 9 units between the base's centreline and the nearest end of
  the modifier. That is what folder-add has. It leaves 6.5 units (1.4 px at 16 px) at weight 5 and
  5.5 units (1.2 px) at weight 7.
- **Across a base stroke** (**proposed**): interrupt the base stroke so that 4.5 units, 1 px at 16 px,
  stay clear around the modifier's painted edge at weight 7. Cut the base only, never the modifier,
  and never cover the line with a background-coloured patch.
- Drop an accent line that runs under the modifier. folder-add leaves out the folder's red line.

## What v1 shows at small sizes

- `calendar` fills in at weight 7 at every size, and at 16 px on a 1× display its dots already merge at
  weight 5. It is a baseline, not an example to follow.
- `file-text` loses most of the space between its lines at weight 7. Three parallel lines 9 units apart
  leave 2 units, under half a pixel at 16 px. Don't use it as a base.
- `folder-add` reads at all sizes and both weights.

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

## Known gaps in the v1 transformer

Recorded here because composition builds on this output; the baselines show v1 as it is.

- `--icon-stroke-linecap` and `--icon-stroke-linejoin` are documented but have no effect on any catalog
  icon. The rules look for `stroke-linecap:round;`, the sources say `stroke-linecap: round;`.
- Strokes of 8 (25 icons) and 5 (1 icon) have no width token, so they ignore `--icon-stroke-width`.

## Updating the baseline

```bash
npm run build:baselines     # rewrite the sheet
npm run capture:baselines   # also recapture the images and bounds; needs Chrome (CHROME_PATH)
npm run test:baselines      # fails when v1 output no longer matches the sheet
```

A changed baseline is a visual change: review the new capture at actual size before committing it.
An approved exception goes in `deviations` in `references.json` and is listed under the sheet.
