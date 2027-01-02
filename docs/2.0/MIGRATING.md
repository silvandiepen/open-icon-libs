# Moving from 1.x to 2.0

2.0 breaks 1.x on purpose, to get clean names and one way of working. This page lists everything that
changes and what to do about it. 1.x stays on npm, so an app can move when it suits.

**For contributors:** a pull request that breaks something from 1.x adds it here in the same pull
request: what it was, what it is now, and how to change it.

## Changed so far

The 1.x names and packages still work on the `2.0` branch, next to the new way below. They go once the
whole library has moved.

### One component per icon

The whole library, 1168 icons, is available as components for Vue and React, and as data for plain
SVG. [`catalog/renamed.json`](../../catalog/renamed.json) gives the new name for every 1.x name.

```ts
// 1.x
import { Icon } from 'vue-open-icon';
// <Icon name="media/alarm-bell" title="Notifications" />

// 2.0
import { IconBell } from 'vue-open-icon/icons';
// <IconBell label="Notifications" :size="24" :width="6" />
```

| In 1.x | In 2.0 |
| --- | --- |
| A `span` around the SVG | The `svg` itself. Classes, styles and events go on it |
| `title` | `label`, read aloud by screen readers. There is no tooltip any more |
| Size set with CSS | `size`, `1em` by default. CSS still works |
| Width set with `--icon-stroke-width` | `width`, or the same variable |
| `--icon-stroke-width-xs`, `-s`, `-m`, `-l`, `-fat`, `-xl` and their `-secondary-` versions | Gone. Lines scale with `--icon-stroke-width`, accent lines with `--icon-stroke-width-secondary` |
| `--icon-stroke-linecap` and `--icon-stroke-linejoin` change only some lines | They change every line, except dots |
| `--icon-stroke-width: 6px` works | Give the number only: `--icon-stroke-width: 6`. With a unit, lines with a calculated width break |
| `--icon-line-color` | Gone. Use `--icon-stroke-color` |
| Loaded after the page shows | In your bundle, and only the icons you import |
| `--hours-handle` and `--minutes-handle` on `ui/clock` | `--icon-hour` and `--icon-minute`, as numbers (see Motion below) |

A name that is only known while the app runs goes through `open-icon/lookup`:

```ts
import { loadIcon } from 'open-icon/lookup';

const icon = await loadIcon('notification'); // the bell
await loadIcon('calender'); // Error: There is no icon called "calender". Did you mean "calendar"?
```

**Motion** is new and opt-in. Import the stylesheet once, then say what moves and when:

```ts
import 'open-icon/motion.css';
// <IconBell motion="own" motionOn="hover" />
```

- `motion="own"` fits the icon: the bell rings, the bin opens, the eye blinks, an arrow nudges the way it
  points, the gear spins and the heart beats. Every icon has one. The catalogue says which.
- Or choose a general movement, for any icon: `draw`, `pulse`, `pop`, `shrink`, `beat`, `bounce`,
  `float`, `shake`, `wiggle`, `swing`, `sway`, `spin`, `spin-back`, `flip`, `fade`, `blink` and
  `nudge-up`, `-right`, `-down`, `-left`, `-up-right`, `-down-right`, `-down-left` and `-up-left`.
- `motionOn`: `load` (default), `hover`, `loop` (for instance while busy) or `click`. `hover` also works when the button or link around the icon
  is hovered or focused with the keyboard.
- `--motion-duration` and `--motion-count` adjust it (`--icon-motion-duration` and `--icon-motion-count`
  work too). People who ask for less motion see a still icon.
- Web component: pass `motionCss` from `open-icon/motion` as `motion` to `defineIconElement`, and use
  `motion-on`. There, `hover` means the icon itself, not the button around it.

For `click`, call `playMotion` with the button or the icon: `onClick={(event) => playMotion(event.currentTarget)}`,
from `open-icon/motion`.

**The time on the clock.** `--icon-hour` and `--icon-minute` put the hands of `clock` at that time.
Give plain numbers: `style="--icon-hour: 10; --icon-minute: 10"`. The hour hand moves along with the
minutes, and hours past 12 work too. Without them the clock is as drawn, and setting one alone is fine.
No stylesheet is needed, and with `motion="own"` the hands turn from that time and come back to it.
Only `clock` can do this: the hands of `alarm-clock`, `watch`, `clock-recent` and `history` are drawn
as one line, and `stopwatch` has a single hand. A hand that a sign cuts (`combineIcons`) stays as drawn.

**The colours of the traffic light.** `--icon-light-stop`, `--icon-light-wait` and `--icon-light-go`
colour the top, middle and bottom lamp of `traffic-light`:
`style="--icon-light-stop: #e5484d; --icon-light-wait: #ffb224; --icon-light-go: #30a46c"`. A lamp whose
property is not set keeps the accent colour, so nothing changes until you set one. It works with and without
`motion="own"`, needs no stylesheet, and reaches the icon in Vue, React, plain SVG and the web component.

**Movements without icons.** The general movements are a package of their own, `open-icon-motion`, for
any element. It has no dependencies and its stylesheet is about 1 kB compressed:

```ts
import 'open-icon-motion/motion.css';
// <button data-motion="pulse" data-motion-on="hover">Save</button>
```

`open-icon/motion.css` holds these too, plus the moving parts of icons (13 kB minified, 2.9 kB
compressed). With `motion="own"` an icon without moving parts renders its general movement
(`data-motion="nudge-right"` on an arrow), so the small stylesheet is enough for it.

**Two icons in one** switch with `on`:

```ts
import { createIcon } from 'vue-open-icon/create'; // or react-open-icon/create
import { IconPlayPause } from 'open-icon/pairs';
const PlayPause = createIcon(IconPlayPause);
// <PlayPause :on="playing" />
```

`IconPlayPause`, `IconMenuClose` and `IconEyeEyeOff` are ready. `pairIcons(IconLock, IconUnlock)` makes a pair
from any two icons, your own included. Without `open-icon/motion.css` a pair switches at once.
`--icon-switch-duration` sets the speed.

**Web component:** `defineIconElement({ icons: [IconBell], load: loadIcon })` from
`wc-open-icon/element` registers `<open-icon name="bell" size="24" width="6" label="Notifications">`.
Leave out `load` to allow only the icons you list.

**Angular:** `OpenIcon` from `ng-open-icon/component` takes the icon itself, so a wrong one is a type
error: `<open-icon [icon]="bell" [size]="24" label="Notifications" />`.

**A sign on a base.** `combineIcons` from `open-icon/combine` puts a sign on a corner of any icon and cuts
the base around it, or inside the base's open area, where nothing is cut. The result is a normal icon, named after both, such as `folder-add` or `bell-off`, and
it follows the chosen width, colours and size like any other.

```ts
import { combineIcons, IconOff } from 'open-icon/combine';
import { IconAdd } from 'open-icon/icons/add';
import { IconBell } from 'open-icon/icons/bell';
import { IconFolder } from 'open-icon/icons/folder';

const folderAdd = combineIcons(IconFolder, IconAdd);
const bellOff = combineIcons(IconBell, IconOff);
combineIcons(IconFolder, IconAdd, { at: 'top-left' });
combineIcons(IconFolder, IconAdd, { at: 'middle' });
```

Every icon brings its own best corner: the bell takes the sign at the top right, a house at the bottom
left. `at: 'middle'` works on icons with an open area, such as `folder`, `file`, `note`, `button` and
`speech-bubble`, and throws on the others. A sign in the middle is drawn in lines only, in the line colour,
and a base may leave a detail out for it: a folder loses the line across it.

| Where | How |
| --- | --- |
| Vue and React | `const FolderAdd = createIcon(folderAdd)`, with `createIcon` from `vue-open-icon/create` or `react-open-icon/create` |
| Angular | `<open-icon [icon]="folderAdd" />` |
| Plain SVG | `toSvg(folderAdd, { size: 24 })` |
| Web component | `defineIconElement({ icons: [IconFolder, IconAdd], combine: combineIcons })`, then `<open-icon name="folder" sign="add">`. `sign-at` picks the corner or `middle` |

- Signs: `add`, `minus`, `close`, `check`, `heart`, `star`, `lock`, `search`, `arrow-up`, `arrow-down`, `edit`,
  `help` (the question mark), `info`, `eye`, `eye-off`, `heart-broken`, `user`, `shield`, `exclamation`
  (`IconExclamation`) and `off` (`IconOff`, a slash). Any other icon is an error: it would not stay readable that small.
- Call `combineIcons` once, outside your component's render.
- `motion="own"` follows the sign: a heart beats, a plus pops, an eye blinks and a cross shakes. The whole
  icon moves, and a base with moving parts of its own keeps them still.
- The base is cut with CSS `clip-path`. Browsers draw it; design tools and other SVG readers that skip CSS
  show the base uncut.
- `motion="own"` leaves a combined icon still, because a moving part would take its cut with it. The other
  movements work.
- A line cap of `round` or `square` does not round the ends at the cut.
- Bases are not checked. Line icons such as arrows and chevrons make poor ones.

### Icons with a sign are no longer drawn

The drawings of a base with a sign are gone: a sign in the middle of `button`, `file`, `folder`, `note`
and the message bubble, the `-corner` versions of the first four and of `user`, and `package-in` and
`package-out`. Each is still there ready-made, built from the two icons by `combineIcons`, under the same
name in `open-icon/combined`. One import brings one base and one sign.

```ts
// Before
import { IconFileAdd, IconFolderEyeCorner } from 'vue-open-icon/icons';
// Now: the same names, from `combined`
import { IconFileAdd } from 'vue-open-icon/combined/file-add';
import { IconFolderEyeCorner } from 'vue-open-icon/combined';
```

| Package | Import |
| --- | --- |
| Data, plain SVG, Angular, web component | `open-icon/combined/file-add` or `open-icon/combined` |
| Vue | `vue-open-icon/combined/file-add` or `vue-open-icon/combined` |
| React | `react-open-icon/combined/file-add` or `react-open-icon/combined` |

| Old name | Is now |
| --- | --- |
| `button-add`, `file-eye`, `folder-x`, `note-help` and the like | The sign in the middle of `button`, `file`, `folder` or `note` |
| `message-add` and the like | The sign in the middle of `speech-bubble` |
| `file-add-corner`, `user-shield-corner` and the like | The sign on the base's corner |
| `x` in any of these names | The sign `close` |
| `package-in`, `package-out` | `package` with `arrow-down` (in) or `arrow-up` (out) |

[`catalog/combined.json`](../../catalog/combined.json) lists all of them with their base and sign.
These names are not known to `open-icon/lookup`. On the web component, `name="file-add"` becomes
`<open-icon name="file" sign="add" sign-at="middle">`.
Drawings with other signs, such as `file-cloud` and `circle-add`, stay.

Your own drawing becomes a component with `createIcon` from `vue-open-icon/create` or
`react-open-icon/create`. Without a framework, use `toSvg` from `open-icon/render` with an icon from
`open-icon/icons/bell`.

## Decided, not built yet

These move up, with exact old and new names, when they are built.

| In 1.x | In 2.0 | What to do |
| --- | --- | --- |
| Names have a category: `ui/folder` | Names are plain: `folder` | Remove the category; the name list below shows exceptions |
| Constants and exports follow the category: `UI_FOLDER`, `IconUiFolder` | One export per icon, named after it | Rename the import |
| Fixed sizes: `ui/add-s`, `ui/add-m`, `ui/add-l`, `ui/add-fat` | One icon with a variable width and size | Use the one name, and set width and size |
| Numbers: `ui/file-add-2` | A word that describes the variant, or no variant | See the name list |
| Separate drawings for a sign on a base: `ui/folder-add` | A combination, ready-made in `open-icon/combined` | See [above](#icons-with-a-sign-are-no-longer-drawn) |
| Icons may look different | Redrawn in the same style | Check places where exact size or alignment matters |

## Name list

[`catalog/renamed.json`](../../catalog/renamed.json) lists every 1.x name, such as `ui/folder`, with
its 2.0 name and whether the new icon is the same, similar, combined (ready-made in `open-icon/combined`) or gone. A command that applies the exact
ones to your code and reports the rest comes with step 7 of [the plan](PLAN.md). New names are not
final until the icons are approved.

The volume icons with blue waves now draw the waves that are off in red: `media/volume-i`,
`media/volume-ii` and `media/volume-off` are `volume-level-low`, `volume-level-medium` and
`volume-level-none`. The hand of `ui/timer` is black instead of brown. There is a new `volume-off`, a
crossed speaker, which was `media/volume-mute`. `ui/stopwatch` has no 2.0 version yet.
