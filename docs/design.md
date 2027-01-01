# Forma, the design of BAUI

This is the one place for how BAUI looks and why. The owner approved this look on 2026-12-23 for every component. Values live in [`src/tokens`](../src/tokens). This guide names a token instead of copying its value wherever one exists.

<picture>
	<source media="(prefers-color-scheme: dark)" srcset="images/dashboard-dark.webp" />
	<img alt="The Forma dashboard: a green tile with the orders to pack, a sales chart, a customer's question, stock and today's appointments, beside a docked sidebar." src="images/dashboard-light.webp" />
</picture>

The [Forma showcase](../stories/shop) is the reference. It is the back office of a shop, built from the library alone. Run `pnpm run storybook` and open Layout / Shell / Forma to see each page on any screen, in both themes and in Arabic. `pnpm run visual Button` puts a component beside the page of the showcase that is closest to its job.

**Find a rule:** [Hierarchy](#hierarchy) · [Layout](#layout) · [Space and size](#space-and-size) · [Corners](#corners) · [Type](#type) · [Color and contrast](#color-and-contrast) · [Depth](#depth) · [Controls](#controls) · [Data and images](#data-and-images) · [New component](#build-a-new-component) · [Review](#review-a-screen)

[Design checks](design-checks.md) says which of these rules a tool measures. Apps that use BAUI have [a guide of their own](../kit/skills/baui/references/design.md).

## Hierarchy

Build the page around the decision someone has to make. The showcase opens with what to do now, then how sales develop, then what waits for an answer, then the records behind it.

1. **Context:** where people are. One `h1`, short, with at most two controls beside it.
2. **Answer:** the thing to do or the number that matters, in the largest tile.
3. **Explanation:** one main chart, a list or a ranking.
4. **Evidence:** real records to scan, compare and open.
5. **Work:** the form, after the data it uses.

- When in doubt, use more space and fewer things. When a screen feels crowded, remove repeated labels and decoration first, then move secondary tasks into details. Protect text size, padding and tap areas.
- Give each group one clear next action: a filled button for the main task, a soft one for a second task, a link to go somewhere.
- A tile or panel answers one question. Inside it, group with space and alignment. Never put a card around every row.
- Vary the size of tiles by what needs attention. Four equal number tiles in a row say that nothing matters most.
- Use strong color in one area at a time, so a line in a chart or a status still stands out.
- Labels share their left edge, amounts their right edge. If alignment explains the grouping, leave out the divider.
- Keep a filter that affects the results visible and easy to clear.

## Layout

Start with the narrow layout and add columns when the content fits. The window decides the layout of the page. The space **inside a panel** decides the layout of its content, through container queries, because a sidebar can make a wide screen behave like a small one.

| Window        | Page                                     | Navigation                                                    |
| ------------- | ---------------------------------------- | ------------------------------------------------------------- |
| Below `39rem` | One column. Small tiles may share a row. | A bar at the bottom. A drawer holds the rest.                 |
| From `39rem`  | Tiles in a `Bento` of 12 columns         | A sidebar, shrunk to its icons. A `Navbar` stands at the top. |
| From `76rem`  | The same, with more tiles in a row       | The wide sidebar                                              |

- The page is at most `96rem` wide and centered. The canvas reaches the edges of the window.
- **The sidebar is docked** and stands on the canvas without a panel of its own. When a page brings its own list, the list stands beside the sidebar and the sidebar shrinks to its icons. `floating` puts it on a panel.
- **The centered `Navbar`** is for landing pages and small tools.
- Use `minmax(0, 1fr)` and `min-inline-size: 0` where long content could force a grid wider. Let titles and groups of buttons wrap.
- Only a carousel or a wide table scrolls sideways. The page fits at 320px.
- Swipe areas use native scrolling and Scroll Snap, show a part of the next item and never move by themselves. Every item is reachable by tap and keyboard.
- On short phones, reduce the space at the top and the height of charts first.

## Space and size

**The parent owns the gap, the panel owns its padding.** Use `gap` on the parent and reset the margins of headings, paragraphs and lists. A row does not know what follows it.

- Tiles stand `--baui-gap` apart: 14px on phones, up to 24px on a wide screen.
- Panels have `--baui-pad` inside: 24px on phones, up to 32px on a wide screen.
- The page keeps `--baui-inset` from the edges of the window.

| Distance    | Between                                                                  |
| ----------- | ------------------------------------------------------------------------ |
| 2 to 4px    | Parts of one label, such as a name and its second line                   |
| 6 to 10px   | Parts of one control or item, such as an icon and its text               |
| 10 to 12px  | Equals in one group, such as buttons beside each other                   |
| 16 to 24px  | Groups, such as two fields or a title and its content                    |
| 32px and up | The edge of a panel and its content on a wide screen, or parts of a page |

Sizes that do not change with the window:

| Token                   | Size | Use                                                      |
| ----------------------- | ---- | -------------------------------------------------------- |
| `--baui-target`         | 48px | Height of buttons, fields, chips and segments everywhere |
| `--baui-row`            | 60px | Row in a sidebar, list or inbox                          |
| `--baui-record-picture` | 60px | Picture in a row, which is then 84px high                |

- Rows have no lines between them. Table rows are 72px high without lines. The `dense` variant keeps lines.
- Measure what the eye sees: the top of the capital letters, the edge of a picture, the bottom of a badge. A difference of 1 or 2px is fine when it makes edges look even.
- Count each gap once. Common causes of too much space are a tall link in a header, padding of the last row on top of the panel's padding, and a stretched tile.

## Corners

Choose the shape by what a thing is, then its radius from the inside out. **Every free-standing card has four equal corners**, whatever opens or stands beside it.

| Family  | Shape                                        | Use                                                  |
| ------- | -------------------------------------------- | ---------------------------------------------------- |
| Surface | `--baui-card-shape`, `--baui-surface-radius` | Panels, tiles, pictures, fields, menus, rows         |
| Pill    | `--baui-pill-shape`, `--baui-pill`           | Buttons, navigation, segments, badges, chips         |
| Round   | Ordinary round corners                       | Avatars, dots, chart points, switch knobs and tracks |

1. Start with the radius of the innermost shape: `--baui-curve-tile`, `--baui-curve-field` or `--baui-inner-curve`.
2. Add the distance between the two edges, usually the padding and border.
3. The sum is capped at 2rem, so roomy panels don't turn into pills.
4. Where the browser draws smooth corners, the radius grows by `--baui-corner-scale`. Without them, plain `border-radius` remains.

`--baui-surface-radius` does this from `--baui-shape-inset` and `--baui-shape-inner`. [Design checks](design-checks.md#corners-by-construction) has an example. Something attached to the edge of the window or to a neighbor rounds only its free corners.

## Type

DM Sans Variable for body and titles, with `--baui-body-font` and `--baui-display-font` to replace it.

| Role                                  | Token                                       | Weight     |
| ------------------------------------- | ------------------------------------------- | ---------- |
| Title on a landing page               | `--baui-text-poster`, `--baui-text-display` | 620        |
| Page title, 30px on phones, else 34px | `--baui-text-title`                         | 620        |
| Panel title                           | `--baui-text-heading`                       | 620        |
| Number in a tile                      | `--baui-metric-size`                        | 600        |
| Content                               | `--baui-text-body`, 16px                    | 450 to 500 |
| Control                               | `--baui-text-control`, 15px                 | 560        |
| Second line                           | `--baui-text-md`, 14px                      | 450 to 500 |
| Chart and help                        | `--baui-text-sm`, 13px                      | 450 to 500 |

- `Input`, `Textarea` and a `Select` in a `Field` have 16px, and any other `Select` has it on touch screens, because an iPhone zooms into a field with smaller text. The period in the header of a phone and the HTML fields of the rich text editor keep smaller text, so it still zooms into those.
- Size leads, weight separates, muted color supports. The heaviest weight stays with titles.
- Only titles and large numbers have tight letter spacing. Small text has none.
- Write titles in sentence case and use `text-wrap: balance` on short ones.
- Use `tabular-nums` for columns of prices, dates and chart labels. Align amounts at the end with the same number of decimals.
- Let labels wrap before you shrink text. After a font change, look at the longest amount, title and link again.

## Color and contrast

The page is neutral: one flat canvas, white tiles without a border or shadow, a near-black main action. In the dark, higher surfaces are lighter. Every color is a token with a light and a dark value.

- **No accent color in the interface itself.** The primary color and lavender belong to data, pictures and tiles. Spinner, progress, rating, checks, unread marks, own chat messages and current states use ink or a neutral fill, unless the caller sets a tone. The focus outline keeps its color.
- **Selected** is a white tile on the page and a soft one inside a white panel, with dark text and a dark icon, in navigation at weight 600. It stays stronger than hover. Views and tabs use a soft track with a white tile.
- **Counts** are small dark pills with a light number.
- **Tinted tiles** have a soft gradient at 150 degrees from a light to the full tint, with ink text.

### Give color a job

| Job       | Color                        | Goes with                                                                       |
| --------- | ---------------------------- | ------------------------------------------------------------------------------- |
| Category  | Surface and ink of a tone    | A word on a chip, tag or event, or an icon on a tile                            |
| Status    | A status tone                | A word and an icon: a check for ready, a clock for waiting, a cross for stopped |
| Attention | A tinted tile                | A title, the reason and one next action                                         |
| Hero      | `--baui-accent` and its ink  | One card or confirm action per screen, where an app wants one                   |
| Identity  | A tone derived from the name | Initials without a photo                                                        |

1. **Color never stands alone.** Print the word. Give a status an icon too. A dot only repeats what the text says.
2. **Tint small things and a few tiles.** Forms, tables, charts and long text stay on neutral panels.
3. **Keep status and category apart.** Green, amber and red mean ready, waiting and stopped. Blue also means information. Categories take blue, pink, peach, lime, lavender, yellow, sky and mint, in that order.
4. **One meaning, one tone.** A category keeps its tone in chips, events, tiles and filters. Map it once, in data.
5. **Text on a tone** uses the tone's ink, `--baui-ink` or `--baui-mute`. Never put text on a solid color. Dots, bars and stripes use the solid color.
6. **In forced colors** a tinted surface gets a border and keeps its words and icons.

`data-tone` sets `--baui-tone-surface`, `--baui-tone-ink`, `--baui-tone-solid` and `--baui-tone-edge` on an element. The edge color only decorates. All tones are in [tones.css](../src/tokens/tones.css). To change one, set these four again in your own stylesheet and measure the pairs.

### Check the actual pair

[WCAG 2.2](https://www.w3.org/TR/WCAG22/) AA is the least: **4.5:1** for text, also for help, placeholders and chart labels, **3:1** for large text, essential icons, control edges and chart marks. [The token test](../tests/tokens.test.ts) measures every tone and the accent.

1. Measure against what lies directly below. On a gradient, check both ends. Over glass or a picture, take the worst place.
2. A soft fill alone does not show where a field is. Its edge has to reach 3:1.
3. Check hover, pressed, selected, focus and error in both themes.
4. If a pair fails, change the text color first, then the surface. Never round a failing value up.

## Depth

Ask what lies above what. A change of fill and a gap often say it without a shadow.

| Layer                                      | Shadow                                         |
| ------------------------------------------ | ---------------------------------------------- |
| Panels, tiles, buttons, fields, rows, tabs | None                                           |
| A bar or sidebar on a panel of its own     | `--baui-shadow`                                |
| Toast, or a bar fixed at the bottom        | `--baui-dock-shadow`, `--baui-floating-shadow` |
| Menu, popover, dialog, drawer              | `--baui-floating-shadow`                       |
| Tooltip and chart readout                  | `--baui-tooltip-shadow`                        |

- Light comes from above, so shadows have no horizontal offset. They are faint, layered and tinted like the canvas.
- Nothing lifts because it is selected or under the pointer.
- Objects without a background take `filter: drop-shadow()`, so the shadow follows their shape.
- The bar on phones is solid. Reserve `--baui-dock-space` at the end of the page and in its scroll padding, so the last action and the focus can move clear of it. `Shell` does this.
- The sticky `Navbar` is glass: a translucent background, never opacity on the text. It is solid with reduced transparency, more contrast or without support for the filter.
- Dialogs and drawers come up from the bottom on phones. Side drawers float 12px from the edge.

## Controls

| Task                             | Use                                                                        |
| -------------------------------- | -------------------------------------------------------------------------- |
| The main action                  | A filled button that names the result: "Save changes"                      |
| Reset, cancel or a second action | A soft button                                                              |
| Go somewhere                     | A link. Repeated ones such as "View all" need a specific accessible name.  |
| Choose one of two to five views  | `Segmented`, or `Tabs` if each has a panel                                 |
| Turn one thing on or off at once | `Switch`                                                                   |
| Choose from a longer list        | `Select`, or `Combobox` with a search                                      |
| Show something in passing        | `Popover`. Use a `Dialog` only if people have to finish or close it first. |

- **Fields** have a gray fill with a thin edge. Hover and focus show the same outline. While someone types, the field takes the color of its panel. Disabled fields are paler and have no edge.
- An invalid field shows **one** error outline, as wide as the focus outline.
- **Hover** changes the fill, never the size or position. **Keyboard focus** is an outline that nothing clips. Inside something that scrolls, put it on the inside.
- Tell the state through the native control or `aria-current`, never by the fill alone.
- Colors change in `--baui-fast`, knobs and chevrons move in `--baui-move`, and only without `prefers-reduced-motion`. Nothing scales, bounces or shifts the layout.
- A switch keeps the same gap around its knob on every side. Its travel mirrors from right to left.
- Every field has a visible label above it. A placeholder is an example. Help and errors stand at the field and are linked with `aria-describedby`.
- Short fields that belong together share a row where they fit. A select is as wide as its longest value, so choosing one never moves the page.
- Keep what people typed when something fails. Explain an empty result.

## Data and images

- **Charts** have flat colors without patterns, faint solid grid lines and a thin dashed goal. The time before is a gray dotted line, and its bars have a pale fill with an edge in the full color. No label stays on a point. More contrast, forced colors and print add a texture or dash to each series.
- Label only as many ticks as people need to read the scale. Below `36rem` of width a chart leaves out the minor ones. The legend stands in a row of its own.
- Every chart has a summary in words and a table with the exact numbers. Its readout works with pointer, focus and touch.
- **Tables** have roomy rows. Compact ones leave out the date below `57rem` of width. Below `44rem` each row becomes a short record: name and amount first, then details and status. The headers stay available to screen readers.
- **Status** is a badge with a word and an icon. Filtered and empty results say what happened.
- **The calendar** gives every day a tile and every category a tone.
- **Pictures** of products use `object-fit: contain`, portraits use `cover`. Reserve their space before they load. Leave `alt` empty if the text beside them already says it.
- A tile holds at most one object, in a hue that fits its tone, at the lower end corner. Make the object smaller before it competes with the number.
- **Icons** are open lines in `currentColor` with round ends, 20px in a control and 18px in a button. An icon without text has an accessible name.

## Build a new component

1. Start from the component whose job is closest. Reuse its rows, badges, links and tokens. Add a token only if a repeated role has none.
2. Use semantic HTML first: landmarks, headings, lists, tables, `dl`, `fieldset`, labeled inputs, links to go somewhere and buttons to do something.
3. Prefer CSS to scripts: Grid, container queries, `clamp()`, `:has()`, Scroll Snap, `popover`, anchor positioning. Keep native keyboard behavior.
4. Make enhancements optional. Check plain corners, a solid bar and the native select.
5. Keep the fonts, the primary and the secondary color configurable, with a value for each theme.
6. Show it in a real task with believable content. If the showcase needs it, use it there.

## Review a screen

Look at actual size first, then at the details.

| Check              | It passes when                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| First glance       | The purpose, the leading value and the next action are clear. Nothing else competes with them.                     |
| 320, 375 and 390px | The page fits, labels are readable and the last action scrolls clear of the bar at the bottom.                     |
| 768 to 1440px      | Columns change before content collides. Panels beside a sidebar still work. No short list is stretched.            |
| Space              | The gaps look even at the visible edges, also after filtering to one row.                                          |
| Corners            | All four corners of a card match, and opening something leaves them stable.                                        |
| Depth              | Tiles separate from the page quietly. Selected things stay flat. Popovers stay at their trigger.                   |
| Text and data      | Long names, large amounts, zero, a negative change and no results hold up.                                         |
| Contrast           | Both themes pass, also for focus, selected, pressed and error.                                                     |
| Keyboard and touch | The order follows the reading order. Focus stays visible. Space, Enter, arrows and Escape work. Swiping has a tap. |
| Accessibility      | Names, roles and values are right. 200% text, forced colors, reduced motion and reduced transparency work.         |
| From right to left | Order, chevrons and motion mirror. Popovers open beside their trigger.                                             |

### Further reading

- [Atlassian](https://atlassian.design/foundations/spacing) and [Carbon](https://carbondesignsystem.com/building-blocks/foundations/spacing/overview/) on space and who owns a gap, and [Utopia](https://utopia.fyi/space/calculator) for fluid values
- [Cloud Four](https://cloudfour.com/thinks/the-math-behind-nesting-rounded-corners/) on nested corners and [OrgPad](https://orgpad.info/blog/squircles) on smooth ones
- [Josh Comeau](https://www.joshwcomeau.com/css/designing-shadows/) and [Tobias Ahlin](https://tobiasahlin.com/blog/layered-smooth-box-shadows/) on shadows, [web.dev](https://web.dev/articles/backdrop-filter) on glass
- W3C on [carousels](https://www.w3.org/WAI/tutorials/carousels/), [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [other contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
