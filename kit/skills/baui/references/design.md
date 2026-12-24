# Forma design rules for app builders

These rules decide what goes on a screen and where. The components already handle sizes, corners, type, color values, shadows and breakpoints, so none of that appears here.

## Plan the page around one question

Name the decision the screen supports and what should stand out first. A store overview answers **How is the store doing?**, then **What changed?**, then **Which orders need attention?** Lay out the page in that order:

1. **Context:** one `Heading level={1}` with a short title. Put the period or scope beside it in the same `Cluster`, with the page's one primary action.
2. **Answer:** up to four `Metric`s in a `MetricGrid`. The value leads. Each has a short label and a trend with direction and period.
3. **Explanation:** one main `Chart` in the wide column of a `Dashboard`, with a supporting list in the narrow column.
4. **Evidence:** the records people scan and check, in a `fullWidth` `Panel` with a `DataTable`.
5. **Work:** forms that use the data come after it.

Other products swap the questions. An inbox leads with unread items, then the list, then the open conversation. A settings page leads with the title and groups fields by topic. Do not add metric tiles to a page that does not answer a numeric question.

## Decide what stays visible

| If an element helps someone...                   | Put it...                                           |
| ------------------------------------------------ | --------------------------------------------------- |
| Understand the whole screen                      | In the page title row, such as the reporting period |
| Understand one result                            | Beside that result, such as a metric's trend        |
| Scan many similar items                          | In one repeated, aligned row pattern                |
| Make an occasional comparison or see every value | Behind a quiet link to a detail view                |
| Change a personal preference                     | In settings                                         |

When the screen feels crowded, remove repeated labels and decoration first, move secondary tasks to a detail view, and show fewer sample rows. Only then tighten groups. When it feels empty, bring related items together before adding content.

## Lay out with components

- `Shell` centers the page and sets the gutters. `Stack` stacks sections with the section gap. `Dashboard` pairs a wide primary panel with a narrower supporting panel on wide screens and stacks them on phones. `Grid` fits equal columns, such as two short fields side by side. `Cluster` keeps actions in a wrapping row.
- The parent owns the gap and the panel owns its padding. Never add margins between sections or wrap rows in extra divs for spacing.
- Use a `Panel` when its contents answer one question together. Inside a panel, group with `Stack` gaps, alignment or a `Divider`. Never put a card inside a card.
- Keep related labels on one left edge and comparable amounts on one right edge. `DataTable` and `Text tabular` do this for you.
- Design narrow first. Every task must work at 320 px wide without page-level horizontal scrolling. Phones show one column. Metrics swipe, and `MetricGrid` adds a "Compare all" switch.

## Hierarchy and text

- Lead with size, separate with weight and support with muted color. The metric value can be larger than the page title.
- Use sentence case. Keep titles short. One `h1` per page and `h2` for panels. `Heading` picks the size.
- Use `Text tone="muted"` for supporting text and `Text tabular` for numbers that line up. Align prices to the end of their column.
- Give each group one clear next action: a filled `primary` button for the main task, a `secondary` button for reset or cancel, and a `quiet` link for navigation such as "View all".

## Color with restraint

- Light is the default. Spend strong color in one area at a time. Pastel metrics lead. The panels below stay neutral so a chart line or a status stands out.
- The primary action is near black in light mode and near white in dark mode. It is not the brand color.
- Keep categorical color apart from status. Pair Delivered with `success`, Pending with `warning`, Shipped with `info`, and always print the word.
- Pair every change color with an arrow and words such as "Down 2.1% from the previous period". `Metric` does this when you pass `trend.direction` and `trend.label`.
- To brand the app, set `--baui-primary`, `--baui-secondary` and fonts through `Theme`'s `style`. Do not change the action or status colors.

## Choose the control

| Task                                   | Control                                                                                       |
| -------------------------------------- | --------------------------------------------------------------------------------------------- |
| Main action                            | `Button variant="primary"` with a verb and an object, such as "Save changes"                  |
| Reset or cancel                        | `Button variant="secondary"`, kept apart from the primary                                     |
| Go to more data                        | `Link variant="quiet"`. Give repeated "View all" links a specific `aria-label`.               |
| One of two or three views              | `Segmented` with `Radio`                                                                      |
| An on/off setting that applies at once | `Switch` with a stable label                                                                  |
| A period or filter                     | `Select` with `variant="period"` or `"filter"` and an icon                                    |
| Context on demand                      | `Popover` from a button. Use `Dialog` only when the task must be finished or dismissed first. |

Put a visible label above every field through `Field`. A placeholder is an example, never the label. Show errors next to the field with a correction, keep typed values after a failed action, and put the result of an action right below it.

## Data, charts and tables

- Give a `Chart` one main series and at most one dotted comparison. Pass `series` only when people compare a few named things, up to about five, and stack bars when the total matters too. Each series gets its own color, in an order that also works for color-blind readers. Set `tone` where a filter removes series, so the others keep theirs. Give a series that sums up the rest `tone: "gray"`. Leave out `tick` and the chart labels as many dates as fit. Set it only to choose them yourself. Leave out `max` and `yTicks` so the scale follows the data, and shorten its labels with `formatTick`. Pass `null` for a day without a reading, never 0. Mark a goal or a threshold with `limit` and name it in `limitLabel`. Write a `summary` with the period, total, comparison and peak.
- Split one total with a `Breakdown`: a bar by default, a ring when the panel has room beside the list. Group small parts as "Other" with `tone: "gray"`, so at most six remain. When more items matter, or their order does, use `variant="ranked"`: five to ten rows from high to low, each measured against the first. It shows no shares, because the best few are not the whole.
- Use a `Heatmap` to find the busy hours of a week, not to compare exact amounts. It has one color in five steps, so name the busiest time in `summary`. Pass `null` for hours without an amount, such as closing time.
- A `Sparkline` fills its own height, so it shows a direction, not an amount. Print the current value beside it, and never compare two lines by height.
- An overview table shows a few recent rows and a "View all" link. The full view adds `FilterBar`, sorting and paging. `DataGrid` sorts and pages for you.
- When a whole `ListItem` opens something, put its menu or button in `actions`, not in `trailing`. Pass `target`, `download` or `command` with `commandfor` through `rowProps`.
- Mark `DataTable compact` cells with `data-cell` (`id`, `primary`, `secondary`, `date`, `status`, `amount`) so rows turn into compact records on phones. A header with a `SortHeader` or a checkbox needs `compact="controls"`: its controls then stay above the records. Mark a column of row checkboxes with `select` and one of row buttons or menus with `actions`.
- Give any other column `data-cell="field"` and its name in `data-label`: a record then shows both on a line of their own. Put sums in a `tfoot` with the same markers.
- A long table that stays a table gets `stickyHeader` with a limited height in `scrollProps`, and `stickyColumn="first"` so each row keeps its name while it scrolls sideways.
- Use `Badge` with a word for status. Keep decimal precision consistent within a column.

## States

- **Empty:** keep the filters visible, explain why nothing shows and offer the next action in an `EmptyState`, such as "Clear filters".
- **Loading:** reserve the space with `Skeleton` and announce loading once on the region. A `Chart` with `aria-busy` and empty `data` keeps its own height and shows its `summary`, such as "Loading revenue".
- **Saved or changed:** confirm with a `Toast` message, with an Undo action where that is possible, or a `Status` close to the action.
- **Errors:** use `Field`'s `error` for a field and `Alert` with its error or warning tone only for urgent problems that block the task.
- **Notices:** use `Alert tone="info"` or `"success"` for a banner that can wait, such as a trial that ends soon, with a heading, one action and a dismiss button.
- Try long names, large amounts, zero, negative changes and no results.

## Dark mode, languages and direction

- Switch the whole page with `<Theme mode="dark">`. Never hard-code colors, so both themes keep their contrast.
- Set `lang` and `dir` on `Theme`. Pass translated copy, including accessible names. Format dates and amounts with `Intl` in the user's locale.
- If you must write CSS, use logical properties such as `margin-inline-start` and `inline-size`, so right-to-left layouts mirror.

## Accessibility

- Give the page landmarks: `main`, a `Navbar` with `aria-label`, and a `SkipLink` first when there is a header.
- Name every `Panel` with `aria-labelledby` and every `MetricGrid`, `DataTable`, `FilterBar` and icon-only button with `aria-label`.
- Use links for navigation and buttons for actions. Keep keyboard focus visible and in reading order.
- Give `Avatar` an empty `alt` when a name sits next to it, and decorative icons no name.
