# How to draw in this style

Read [STROKE-RULES.md](STROKE-RULES.md) first. This page is about how the drawings look. The numbers
were measured on the 1,069 icons that came from 1.x (all of them bounds and shape styles, about 500
looked at large). Coordinates are centre lines in the 72 unit viewBox, before the line width.

## Sizes

Work from one of a few boxes. Of the 1,069 icons, 388 are 54 units on their longest side, 374 are 45
and 122 are 49.5.

| Shape | Box | Examples |
| --- | --- | --- |
| Square or circle around content | 45 × 45, from 13.5 to 58.5 | `circle-check` (r 22.5), `square-check`, `button`, `folder`, `package` |
| Large square or circle | 54 × 54, from 9 to 63 | `globe` (r 27), `window`, `image`, `terminal`, `medical-cross` |
| Tall | 45 × 54 or 36 × 54 | `file`, `clipboard`, `map-marker`, `tablet` |
| Wide | 54 × 36 | `mail`, `credit-card` |
| Bare signs | 25.5 to 36 | `add` (36), `check` (31.5), `close` (25.5) |

A pointed or round shape may overshoot: `shield` is 49 × 54, `warning` 51 × 43, `sun` 62.

Keep anchors on multiples of 4.5 where you can, else on whole or half units. Small curved parts copied
from another icon keep their own numbers.

## Lines

- One width: 4 in the source (4,293 of 4,396 stroked shapes), drawn at 5 by default.
- Butt caps (72%) and miter joins (68%) are the norm. Round caps are for dots, calendar rings, short
  ticks and soft things such as clouds.
- Dots are zero-length lines with a round cap, usually 6 wide (`calendar`, `shopping-bag-discount`)
  and 8 for eyes (`ai-face`).
- Never outline a stroke. A solid black shape is rare: dots, wheels, a few pictograms.

## Corners and angles

- Rounded rectangles have radius 4 (`calendar`, `file`, `credit-card`). Radius 2 for small or inner
  boxes (`grid-four`, `chip`), 6 or 8 for soft bodies (`camera`, `video-camera`, `tram`).
- A corner of radius 4 in a path is `c0,2.21-1.79,4-4,4`.
- Some corners stay sharp on purpose: `shield`, `padlock`, `medical-cross`, `package`.
- Slanted things lie at 45° (`edit`, `plaster`, `key-diagonal`). Arrow heads are two legs at 90°,
  9 or 13.5 long (`share-tray`, `upload`).

## Gaps

- Parallel lines sit 9 apart or more, centre to centre (`chip` pins, `calendar` days, `window-browser`
  dots). That leaves 4 units clear at width 5 and 1 at width 8.
- A detail that would close at width 8 gets `data-max` (it stops growing) or `data-until` (it goes
  away). If that is not enough, draw a second version in `catalog/heavy`.

## Colour roles

| In the source | Role | How much |
| --- | --- | --- |
| `#010101` stroke | The object | Every icon |
| `#ed2024` stroke | The one detail that tells: a band, a button, what is inside, what moves | 46% |
| `#ed2024` fill at `opacity: .5` | The pale area of the body | 79% |
| `#fff` fill | A hole that has to stay light | Rare |

- The pale area follows the outline of the main body exactly (`file`, `trash`, `mail`). Arrows,
  chevrons, letters and other bare line icons have none.
- Red is a part, never decoration: the folded corner of `file`, the bars of `trash`, the shackle of
  `lock`, the pins of `chip`, the dots of `calendar`.
- The icon must read with the area transparent and the red in the same colour as the black.

Order in the file: areas first, then red lines, then black lines.

## Detail

Half of the icons are 4 shapes or fewer (not counting the area); three quarters are 5 or fewer. Draw
the object from the front or side, without perspective (`box` and `cube` are the exception). A repeated
thing is drawn once and reused: the person of `user`, the page of `file`, the box of `square-rounded`,
the seal of `seal-rounded`, the bell of `bell`.

## Parts that move

Give `data-part` to what could move on its own: `lid` on `trash`, `shackle` on `lock`, `clapper` on
`bell`.

## What a review has caught

- A flame is a drop with its point up, outlined. A dot on a stick is not a flame.
- No line inside a shape that does not stand for a part. A highlight on an egg reads as a crack.
- Inner lines (a waffle, a seam) run up to the outline, never stop short of it.
- Where two edges meet in a corner, draw one outline through it, not two paths that happen to touch.
- A symmetrical thing is symmetrical in the path too. Check the implicit control point of an `s` segment.
- The pale area comes first in the file, so that no fill is painted over a line.
- Curves have no lumps: one smooth segment per side of a leaf, root or leg.
- A small outline closes at width 8. Make a tiny part solid, or stop a thick line growing with
  `data-max="5"` on that line.
- A part that leaves another starts on its outline: antennae, laces, a handle. None starts inside it.
- A red line ends under a black one or inside the shape, never a little way past it.
- A tool or animal is told by its own silhouette: a paddle has a flat handle (a stick makes a
  magnifying glass), a snake a coil and a head (an S-curve is a letter).
- Check that a mark does not resemble a logo or a known character.

## Before you send it

Put the new icon between four of the library's own from the same category and look at 96, 24 and 16 px
at widths 3, 5 and 8. If you can tell which one is new, draw it again.
