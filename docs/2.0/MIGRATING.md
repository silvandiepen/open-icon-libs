# Moving from 1.x to 2.0

2.0 breaks 1.x on purpose, to get clean names and one way of working. This page lists everything that
changes and what to do about it. 1.x stays on npm, so an app can move when it suits.

**For contributors:** a pull request that breaks something from 1.x adds it here in the same pull
request: what it was, what it is now, and how to change it.

## Changed so far

Nothing yet. The `2.0` branch still has the 1.x names and packages.

## Decided, not built yet

These move up, with exact old and new names, when they are built.

| In 1.x | In 2.0 | What to do |
| --- | --- | --- |
| Names have a category: `ui/folder` | Names are plain: `folder` | Remove the category; the name list below shows exceptions |
| Constants and exports follow the category: `UI_FOLDER`, `IconUiFolder` | One export per icon, named after it | Rename the import |
| Fixed sizes: `ui/add-s`, `ui/add-m`, `ui/add-l`, `ui/add-fat` | One icon with a variable width and size | Use the one name, and set width and size |
| Numbers: `ui/file-add-2` | A word that describes the variant, or no variant | See the name list |
| Separate drawings for a sign on a base: `ui/folder-add` | A composed icon: `folder-plus` | See the name list |
| Icons may look different | Redrawn in the same style | Check places where exact size or alignment matters |

## Name list

The full list of old and new names is generated from the icon records, with for each name whether the
new icon is the same, similar or gone. A command will apply the exact ones to your code and report the
rest. Both come with step 7 of [the plan](PLAN.md); until then no new name is final.
