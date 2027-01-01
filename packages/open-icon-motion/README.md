# open-icon-motion

Quiet, short movements for any element: a button, an image, a `div` or an SVG. Only CSS, and one small
function for clicks. No dependencies, and no icons needed.

```ts
import 'open-icon-motion/motion.css';
```

```html
<button data-motion="pulse" data-motion-on="hover">Save</button>
<img src="logo.png" data-motion="float" data-motion-on="loop" alt="Logo" />
<a href="/next">Next <span style="display: inline-block" data-motion="nudge-right" data-motion-on="hover">&rarr;</span></a>
```

Movements: `pulse`, `pop`, `shrink`, `beat`, `bounce`, `float`, `shake`, `wiggle`, `swing`, `sway`,
`spin`, `spin-back`, `flip`, `fade`, `blink`, `nudge-up`, `nudge-right`, `nudge-down`, `nudge-left`,
`nudge-up-right`, `nudge-down-right`, `nudge-down-left`, `nudge-up-left`, and `draw` for SVGs.

| Attribute or property | Values |
| --- | --- |
| `data-motion-on` | `load` (default), `hover`, `loop`, `click` |
| `--motion-duration` | A time, such as `2s` |
| `--motion-count` | How often it plays on load, hover or click |

`hover` also works when the button or link around the element is hovered or focused with the keyboard.
For `click`:

```ts
import { playMotion } from 'open-icon-motion';

button.addEventListener('click', () => playMotion(button));
```

An inline element such as a `span` cannot move: make it `inline-block`. Your own keyframes get the same
triggers with `data-motion="own"` and `--motion-name: my-keyframes`. Inside a shadow root, add the
`motionCss` string as a style.

People who ask their system for less motion see a still element.
