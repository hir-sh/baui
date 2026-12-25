---
name: baui
description: Build or review React screens with the BAUI component library (@hir-sh/baui) in its Forma style, such as admin dashboards, record tables, forms and settings pages. Use whenever code imports @hir-sh/baui or a UI task runs in a project that has it installed.
---

# Build Forma screens with BAUI

BAUI components carry the Forma look: spacing, type, corners, color and responsive behavior. Compose them and leave their styling alone. If a screen needs CSS beyond the setup below, the composition is usually wrong.

## Set up once

1. Import `@hir-sh/baui/styles.css` once in the entry file, before app CSS.
2. Load the font, or text falls back to the system font: `npm install @fontsource-variable/dm-sans` and `import "@fontsource-variable/dm-sans";` in the entry file.
3. Wrap the app in `<Theme lang="en">` and every page in a `Shell`. Add `mode="dark"` for dark and `dir="rtl"` for right-to-left. The page then fills the window on the theme's canvas. The only CSS of your own is `body { margin: 0; }`.

## Compose the page

```tsx
<Theme lang="en">
	<Shell>
		<header>{/* optional: Cluster justify="between" with brand, Navbar and account actions */}</header>
		<main>
			<Stack>
				<Cluster justify="between">{/* Heading level={1} + period Select + one primary action */}</Cluster>
				<Dashboard>{/* MetricGrid, a wide Panel, a narrow Panel, then fullWidth Panels */}</Dashboard>
			</Stack>
		</main>
	</Shell>
</Theme>
```

Order the page by the question it answers: context (title, period), the answer (a few key numbers), the explanation (one chart and a supporting list), the evidence (records), then work (forms). Put each section in a `Panel` with a `PanelHeader` that starts with a `Heading`.

## Choose the component

| Job                                                   | Use                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Page frame and gutters                                | `Theme` > `Shell` > `main`                                                                                                                                                                                                                                                                                                                                                                             |
| Vertical rhythm, rows of actions, equal columns       | `Stack`, `Cluster`, `Grid`. They own the gaps.                                                                                                                                                                                                                                                                                                                                                         |
| A list beside the item that is open                   | `SplitLayout` with a `list` and the item as children. Set `open` while the address names an item, and pass the way back as `back={{ href, children }}`. Phones show one of the two. Collapse the `Sidebar` to its icons on such pages.                                                                                                                                                                 |
| What people do on a page                              | `ActionBar` beside the page's `Heading`, with one primary `Button`. On phones it holds on to the bottom of the screen in place of the dock.                                                                                                                                                                                                                                                            |
| Wide panel beside a narrow one                        | `Dashboard`. `MetricGrid` and `fullWidth` panels span both columns.                                                                                                                                                                                                                                                                                                                                    |
| Tiles of different sizes on an overview               | `Bento` of `BentoItem`s. Let `columns` add up to 12 per row, put a tall tile (`rows={2}`) before the low ones beside it, and give small pairs `narrow="half"`. Each item holds one `Tile`, `Panel` or `Metric`.                                                                                                                                                                                        |
| One thing to see or do, with a large picture          | `Tile` with `title`, `description`, `image` and a `tone`. The whole tile is a link with `href`, or a toggle button with `pressed` for ticking off a list.                                                                                                                                                                                                                                              |
| A section of the page                                 | `Panel` with `aria-labelledby`, `PanelHeader` with `Heading` then a quiet `Link` or a `Cluster`                                                                                                                                                                                                                                                                                                        |
| Key numbers                                           | `MetricGrid` of up to four `Metric`s, tones lavender, mint, peach, blue, each with a written trend                                                                                                                                                                                                                                                                                                     |
| Trend over time                                       | `Chart` with a written `summary`, a dotted comparison, a `limit` for a goal and `null` for missing days. It works out its scale.                                                                                                                                                                                                                                                                       |
| Records                                               | `DataTable compact` with `data-cell` markers, `Badge` for status, `Pagination`, `EmptyState` when nothing matches                                                                                                                                                                                                                                                                                      |
| Records to sort or page                               | `DataGrid` with one `columns` entry per column and a `slot` for its place on phones. A column with `rowSelect` and without a slot comes first and holds a `Checkbox` per row. Filter `rows` yourself, for example with `FilterBar`                                                                                                                                                                     |
| Facts about one record                                | `DescriptionList`, such as an order summary                                                                                                                                                                                                                                                                                                                                                            |
| Views of one record                                   | `Tabs`. Not for pages (`Navbar`) or for choosing a value (`Segmented`).                                                                                                                                                                                                                                                                                                                                |
| Ranked items with photos                              | `ProductList` of `Product`                                                                                                                                                                                                                                                                                                                                                                             |
| Labeled inputs                                        | `Field` render prop around `Input`, `Textarea`, `Select` or `FileUpload`                                                                                                                                                                                                                                                                                                                               |
| Settings that apply at once                           | `Switch`. One of several: `Segmented` with `Radio`. Filters: `FilterBar`.                                                                                                                                                                                                                                                                                                                              |
| Actions                                               | `Button` and `IconButton`; `Link` for navigation. One `variant="primary"` per area, `secondary` for reset or cancel, `quiet` for "View all".                                                                                                                                                                                                                                                           |
| Row actions                                           | `Menu` behind an `IconButton`                                                                                                                                                                                                                                                                                                                                                                          |
| Conversations                                         | `Inbox` of `InboxThread` with `count`, `status` and, for actions on several, `selection`. The open one is a `Chat` with `ChatHeader`, `ChatLog` and `ChatComposer`. `InboxLayout` puts the list, the chat and the details side by side, and shows one at a time on phones. In a long `ChatLog`, `latestLabel` adds a button back to the newest message. A `ChatMessage` with `draft` waits to be sent. |
| Feedback                                              | One `Toast` with a `createToasts()` store for results such as "Saved", shown from any code; `Status` for polite updates in place; `Alert` for urgent errors, or with `tone="info"` or `"success"` for a banner that can wait; `Skeleton` while loading                                                                                                                                                 |
| Overlays and extra detail                             | `Dialog`, `Drawer`, `Popover`, `Tooltip`, `Disclosure`                                                                                                                                                                                                                                                                                                                                                 |
| Text                                                  | `Heading` (`level={1}` once per page), `Text` (`tone="muted"`, `tabular` for numbers)                                                                                                                                                                                                                                                                                                                  |
| Several series, or parts of a total over time         | `Chart` with `series`, and `variant="bar" stacked` for the parts. `ChartLegend` puts the names in a panel header instead of `legend`.                                                                                                                                                                                                                                                                  |
| Pick from a list                                      | `Select` for a short list. `Combobox` to find a listed entry by name, such as a customer or several labels; it submits ids. `Suggestions` when other text is fine too.                                                                                                                                                                                                                                 |
| Shares of one total                                   | `Breakdown` with `items`, as a bar, or `variant="ring"` for two to six parts. It lists every amount and share.                                                                                                                                                                                                                                                                                         |
| When most happens, such as orders by weekday and hour | `Heatmap` with the hours as `columns` and a row of `values` per weekday. Give each row a short `tickLabel` for phones.                                                                                                                                                                                                                                                                                 |
| A small trend in a tile, list or table                | `Sparkline` with a written `label`, beside the current value. In a tile, pass it to `Metric` as `chart`.                                                                                                                                                                                                                                                                                               |
| A ranking, such as best products or countries         | `Breakdown` with `variant="ranked"`: five to ten `items` sorted from high to low, each with a bar and, where it helps, a picture in `media`                                                                                                                                                                                                                                                            |

List every component with `npx --no-install baui-catalog index`. Read one with `npx --no-install baui-catalog show Name`, which prints when to use it, what to use instead, its props and an example. Do not read `dist` declarations or `catalog.json` whole.

## Keep it Forma

- **Color:** add none. Panels stay neutral. Color comes only from `Metric` tones, `Chart` series and `Badge` tones. No custom backgrounds, borders, gradients, shadows or colored text.
- **Hierarchy:** one page title, one filled primary action per area, section headings in panels, numbers larger than their labels.
- **Spacing:** let `Stack`, `Cluster`, `Grid` and `Dashboard` set gaps. No margins, no wrapper divs for spacing, no panel inside a panel.
- **Density:** on an overview show at most four metrics, one chart, about four list items and four to eight table rows. Link to the full list with a quiet "View all".
- **Data:** format numbers, money and dates with `Intl`. Write status as a word in a `Badge`. Write trends with direction and period, such as "Up 12% from last month".
- **Names:** label panels with `aria-labelledby`, and `MetricGrid`, `DataTable` and icon buttons with `aria-label`. Pass all visible copy and names in the user's language.
- **States:** plan empty, loading and error states with `EmptyState`, `Skeleton` and `Field` `error`.

## Work in this order

1. Start from the closest recipe: `npx --no-install baui-catalog recipe overview`, `records`, `settings`, `landing` or `pricing`. Keep its structure and replace the data.
2. Look up only the components you use with `npx --no-install baui-catalog show Name`.
3. Run the build until it passes.
4. Review before finishing. Read [the review list](references/review.md). If you can take screenshots, check 1440 and 390 px widths against it and fix what differs.

## References

- [Design rules](references/design.md): page anatomy, hierarchy, spacing, color, density, states, dark mode and RTL. Read it for a new kind of screen.
- [Review list](references/review.md): do and don't, and the final check.
- [Component index](references/components.md): every export by category, generated from the package.
- Recipes: [overview](references/overview.tsx), [records](references/records.tsx), [settings](references/settings.tsx), [landing](references/landing.tsx), [pricing](references/pricing.tsx).
