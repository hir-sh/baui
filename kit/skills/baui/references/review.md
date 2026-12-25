# Review a page

Go through this before you say it is done. Fix each point in the composition, not with CSS.

## At first sight

1. **What is the largest thing?** It has to be the thing people came for. If two things compete, make one smaller.
2. **Is there one dark button?** More than one in view means nobody decided what comes next.
3. **Does it look like this product?** Cover the name. If the page could belong to any other product, the content is too general: use its words, its things, its numbers.
4. **Is it a template?** Four equal boxes in a row, a page of white cards only, a title above every small thing. Vary the sizes, tint two or three tiles and take titles away.
5. **Is there air?** Remove the weakest thing on the page. If nobody misses it, it stays out.

## In the code

`npx --no-install baui-catalog check` finds most of these and names the line. Run it first.

| Look for                                        | Instead                                                          |
| ----------------------------------------------- | ---------------------------------------------------------------- |
| `style=`, class names of your own, `.css` rules | `Stack`, `Cluster`, `Grid`, `Bento` and their `gap`              |
| Color values, gradients, shadows, borders       | `tone` on `Tile`, `Panel`, `Metric`, `IconTile` or `Badge`       |
| `<path d=`                                      | An icon from `lucide-react` in an `Icon`                         |
| Raw `button`, `input`, `select`, `table`        | `Button`, `Field` with `Input` or `Select`, `DataTable`          |
| `"$" + amount`, dates put together by hand      | `Intl.NumberFormat` and `Intl.DateTimeFormat`                    |
| A `Panel` in a `Panel`                          | One `Panel` with a `Stack`, or a `List` with `variant="divided"` |
| `Alert` for a number or good news               | `Metric`, `Tile`, `Toast` or a `count`                           |
| A `Panel`, table or icon button without a name  | `aria-labelledby` with the id of its `Heading`, or `aria-label`  |
| An `aria-label` without the words on the button | Begin with them: "Mark paid, Mia" on "Mark paid"                 |
| Several entries in one table cell               | A row for each, a `List`, or an `EventCalendar` for a plan       |
| A `Button` without `onClick`, a `Link` to `#`   | Do what the label says, or leave it out                          |
| More than one `Heading level={1}`               | One. Panels start at level 2.                                    |

## In use

1. Press every button, link, filter and tab. Each one changes something, or it goes away.
2. Search for something that is not there. The page says so and offers a way back.
3. Do the main task, then undo it.
4. Use Tab to walk through the page. You always see where you are, and dialogs give the focus back.

## In screenshots, 1440 and 390 px wide

- Nothing is cut off, overlaps or scrolls sideways.
- No large empty area inside a tile: give the tile fewer rows or its content more to say.
- No word breaks in the middle, and no button wraps to two lines.
- On the phone the first screen shows what the page is about and the first thing to do.
- Text on tinted tiles is dark, and every icon has the same line and size.
