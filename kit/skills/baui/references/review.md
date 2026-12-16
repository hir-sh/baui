# Review a BAUI screen

## Do and don't

| Do                                                                                     | Don't                                                                       |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Compose `Shell`, `Stack`, `Dashboard`, `Panel`, `Grid` and `Cluster`                   | Write flexbox or grid CSS, margins or wrapper divs for spacing              |
| Use BAUI controls: `Button`, `Link`, `Field`, `Input`, `Select`, `Switch`, `DataTable` | Use raw `<button>`, `<input>`, `<select>` or `<table>` with your own styles |
| Let `Metric` tones, `Chart` and `Badge` carry color                                    | Add hex colors, gradients, colored text, borders or shadows                 |
| One `Heading level={1}`, panel headings at level 2                                     | Several large titles or bold text instead of headings                       |
| One `primary` action per area                                                          | A row of filled buttons                                                     |
| Four metrics, one chart, a short list, a few rows, "View all"                          | Every chart and table you can think of on one screen                        |
| `Intl` for money, numbers and dates                                                    | Hand-built strings such as `"$" + n.toFixed(2)`                             |
| A status word in a `Badge`                                                             | A colored dot or color alone                                                |
| `EmptyState` with a next action                                                        | A blank panel or "No data" text                                             |
| Panels named with `aria-labelledby`, icon buttons with `aria-label`                    | Unnamed regions and icon-only controls                                      |
| Theme `mode` and `dir` for dark mode and RTL                                           | Hard-coded colors or left and right offsets                                 |
| The setup rules for the canvas                                                         | Another UI kit, Tailwind or a CSS reset next to BAUI                        |

## Check before you finish

1. `npm run build` passes without type errors.
2. The page has one `h1`, the title row has the period or scope, and there is one primary action.
3. The order follows the question: answer, explanation, evidence, work.
4. Search the source for `style=`, `#` color literals and `.css` rules. Each one needs a reason the components cannot cover.
5. Every panel, metric grid, table and icon button has an accessible name. Every field has a visible label.
6. Empty, loading and error states exist where data can be missing.

If you can take screenshots, capture the built page at 1440 × 900 and 390 × 844:

- The canvas is a soft gray wash, panels are white, and only metrics, chart lines and badges carry color.
- Gaps between panels are equal. Content sits well inside each panel. Nothing touches a panel edge.
- On the phone, the page fits the width, metrics swipe with a hint of the next tile, and table rows turn into compact records.
- Compare with the matching recipe. Fix differences in composition, not with CSS.
