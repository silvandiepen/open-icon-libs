# Open Icon 2.0 manifest

The editorial source of truth for 2.0: `manifest.json` lists the categories and
`icons/<category>.json` holds the records of one category. `readManifest` and `loadManifest`
give both as one manifest. Records reference files under `icons-src/`; they do not duplicate
SVG geometry. The 1.x generators still operate independently.

`renamed.json` says for every 1.x name what became of it: `same` (the same drawing under a new
name), `similar` (a fixed size or weight that became a setting, or a drawing with a corrected line
width) or `gone`, with the reason. A removed or renamed source in `icons-src/` needs a line there; a drawing that is new in 2.0 has no 1.x name and needs none.

## Identity and discovery

| Field | Contract |
| --- | --- |
| `id` | Stable lowercase kebab-case identity, independent of category or source path |
| `name` | Preferred public name; initially matches the ID but may be renamed deliberately |
| `label` | Human-readable label |
| `description` | Plain description of the drawing and intended use, not marketing filler |
| `source` | Relative SVG path inside `icons-src/`; no traversal or escaping symlinks |
| `category` | One primary browsing category declared in this manifest |
| `tags` | Search concepts, which may overlap between icons; not runtime aliases |
| `aliases` | Explicit equivalent lookup names; globally unique against names and other aliases |
| `family` | Semantic family such as `folder`, `visibility`, or `playback` |
| `state` | Meaningful state or variant such as `closed`, `hidden`, or `paused` |
| `direction` | `none`, `up`, `right`, `down`, or `left`; not an automatic RTL policy |
| `quality` | `pending` or `approved`, with notes; pending prevents editorial release approval |
| `animations` | Empty, or the one movement `motion="own"` gives this icon instead of what `motion.json` says |

All object fields are strict: misspellings produce errors. Two entries cannot claim the
same source file. Aliases never silently win by ordering. Source file existence and
physical containment are checked. This is **metadata validation**, not SVG sanitization
or proof of visual quality.

Historical `icon_` filenames remain source references for now, not new public naming rules.
There are no compatibility aliases for the old API. A clean 2.0 break is intentional.

## Movements

With `motion="own"` an icon with named parts (`data-part` in its source) moves those. Every other icon
moves as a whole, and `motion.json` says how: the first rule whose `name`, `family`, `category` and
`direction` patterns all match wins, and `default` covers the rest. Where a rule gives something that
does not fit one icon, put the movement in that record's `animations`.

The build writes the result into the icon's data as `own`, only where it is not `default`, so the
stylesheet holds movements and no list of icons. `own` can't be `draw`: name the lines to draw with
`data-part="trace"`.

## Names and categories

A name says what is drawn. It has no number, size or category prefix, and a variant gets a word
(`tree-pine`). A sign breaking out of a corner is `-corner` (`folder-add-corner`), a solid arrowhead
is `-triangle`, and a thick outlined arrow is `-block`. The check refuses a name or alias that ends
in a number or a size suffix, and a category with more than 120 icons.

## Editing and validation

Edit a record in its category file, then run:

```bash
npm run check:catalog
npm run test:catalog
```

Use `npm run check:catalog:release` for the stricter editorial release gate. It should
fail today because all entries are pending visual review. Do not mark them approved
to make CI green. Approval requires the visual matrix described in the beta plan.

The new search module is a site/tooling foundation: exact canonical names rank first,
then aliases, then all-token matches across descriptions/tags, then conservative
one-edit typo matches. It has not yet replaced live website search.

Do not import the manifest or metadata search into rendering entrypoints. Future package
generation must emit per-icon geometry separately from descriptions, search and migration
data. Migration mappings will have their own reviewed equivalence records, not aliases.
