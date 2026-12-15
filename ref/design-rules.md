# Forma design rules

Build the page around the decision someone needs to make. In [the store dashboard](dashboard.html), the first question is **How is the store doing?** The next questions are **What changed?** and **Which orders need attention?** That order determines the layout, text sizes, color and controls.

Use the desktop view to judge the balance of the page. Use the phone views to decide what deserves space. All measurements below are CSS pixels at a 16 px root unless noted. Keep the browser's default root size. Use `rem` for sizes that should grow with text.

![Desktop overview: four pastel metrics, a wide revenue chart, a shorter product list and a full-width orders table](forma-desktop-preview.png)

[Phone, light](forma-mobile-preview.png) · [Phone, dark](forma-mobile-dark.png) · [Spacing detail](forma-spacing.png) · [Report controls](forma-controls.png)

**Find a rule:** [Hierarchy](#1-hierarchy-and-density) · [Layout](#2-layout) · [Spacing](#3-spacing) · [Corners](#4-corners) · [Type](#5-typography) · [Color](#6-color-and-contrast) · [Shadows](#7-shadows-and-glass) · [Controls](#8-controls-and-feedback) · [Data](#9-data-and-images) · [New component](#10-build-a-new-component) · [Review](#11-review-a-screen)

**Using the examples:** Start with the [theme and type defaults](#theme-and-type-defaults). Add the spacing, corner and shadow rules to the same stylesheet. The examples use compact selectors. The live preview shows the full responsive behavior. Values in the tables describe the reference. The review checks are targets for every new screen.

## 1. Hierarchy and density

### Plan the reading order

1. **Context:** brand, current destination, page title and time range. Give the page one `h1`. Use a short title like “Overview” when the header already identifies the store.
2. **Answer:** a small set of key numbers. Give the value the most visual weight in each tile. Add a short label, direction of change and comparison period.
3. **Explanation:** one main chart and a supporting list. Give the chart about twice the width of the list on a wide screen.
4. **Evidence:** let people scan real records, compare amounts and check status. Offer filters and the full list here.
5. **Work:** put the report form after the data it uses. On a phone, show its title and an Open action until someone needs the form.

For another product, replace the questions and content. An inbox might lead with unread items, then the message list, then the selected conversation. Do not add four metric tiles to every screen just to match the example.

### Decide what stays visible

| If an element helps someone... | Put it... | Example |
| --- | --- | --- |
| Understand the whole screen | In the page heading | Reporting period |
| Understand one result | Beside that result | Change since the previous period |
| Scan many similar items | In one repeated, aligned row pattern | Name and amount above product and status |
| Make an occasional comparison | Behind a clear local action | Compare all, Details |
| Inspect every value or export data | In the detail view on phones | Analytics with daily values and CSV |
| Change a personal preference | In settings | Navigation position |

- Give each group one clear next action. Use a filled button for the main task, a soft button for a secondary task and a text link for navigation.
- Use a card when its contents answer one question together. Inside a card, group with space, alignment or a quiet fill. Avoid another raised card around every row.
- Spend strong color in one area at a time. The pastel metrics lead. The lower panels are neutral so a chart line or a status stands out.
- Keep the same left edge for related labels and the same right edge for comparable amounts. If alignment explains the grouping, remove the divider.
- Keep important state visible. A filter that still affects results needs a visible way to inspect and clear it, even after returning from a detail view.

**When the screen feels crowded:** remove repeated labels and decoration first. Move secondary tasks into details. Show fewer sample rows. Wrap or stack controls. Only then tighten gaps within a group. Protect text size, panel padding and tap areas.

**When it feels empty:** check for a stacked margin, a stretched list or a hidden control still taking space. Bring related items together before adding content. At tablet width, pair products in two columns rather than leave a long gap between each name and price.

## 2. Layout

Start with the narrow layout. Add columns when the content fits. The viewport sets the page layout. The available width **inside a panel** sets the layout of its contents. A sidebar can make a wide screen behave like a smaller one.

| Viewport | Page layout | Navigation in Automatic mode |
| --- | --- | --- |
| Below `39rem` (624 px) | One column, swipeable metrics and products, compact orders | Floating bottom dock |
| `39rem` to below `58rem` | Two metrics per row, then stacked panels. Pair products if the panel has at least `33rem` inside. | Top, on its own row |
| `58rem` to below `69rem` | Four metrics, chart and products in `1.65fr 1fr`. Keep at least `20.75rem` for products. | Top, between brand and actions |
| `69rem` and up | Four metrics, chart and products in `1.9fr 1fr`. Keep at least `22rem` for products. Orders and report span both columns. | Top, centered where space allows |

- Center the page in a `96rem` maximum width, including its padding. Let the page background extend to the viewport edges.
- Use `minmax(0, 1fr)` and `min-inline-size: 0` where long content could force the grid wider. Let headings and action groups wrap.
- Give panels `container-type: inline-size`. Use container queries for tables, legends, forms and compact action labels.
- At short phone heights below `48rem`, reduce the space above the heading, the metric's vertical padding and the chart height. Keep the value and trend visible. At very short heights below `32rem`, the dock can use labels alone.
- Keep horizontal scrolling local to a carousel or a table that truly needs it. The page itself must fit at 320 px.

### Phone overview

![Phone overview with a hint of the next metric, one trend line and the bottom dock](forma-mobile-preview.png)

- Keep the header to the brand, theme, notifications and avatar. Put navigation settings under the avatar. Keep the time range beside the title.
- Show one large metric and about 18 px of the next tile's color. Keep the next label out of the gutter. Use the page inset as the gap between large metrics.
- Let people swipe with native scrolling and CSS Scroll Snap. Align each resting tile to the content edge. Set `scroll-padding-inline` to the gutter. Use a small progress mark when available. Do not auto-advance.
- Offer **Compare all** to switch to a compact grid and **View all** for the full product list. Every item must be reachable without swiping. Keep the scroll area keyboard accessible.
- Show one revenue line, a few ticks and a Details link. Move the comparison, chart switcher, peak label, daily table and export to Analytics.
- Show three recent orders by default. Use the full view for filtering. Keep an active filter visible on the overview. Let the report open below the orders.

## 3. Spacing

### Pick a distance by relationship

Use a 4 px rhythm for most choices. Use 2 px steps for small details. Allow fluid values between steps. The same number does not need to serve every direction or every screen.

| Distance | Relationship | Use |
| --- | --- | --- |
| 2 to 4 px | Parts of one mark or label | Dock icon to label, name to supporting text, switch inset |
| 6 to 8 px | Parts of one control or item | Icon to text, label to field, image to product name |
| 10 to 12 px | Peers in one group | Product tiles, action buttons, preview tiles |
| 16 to 24 px | Separate groups | Panel gap, field groups, heading to content |
| 20 to 32 px | Space inside a main panel | Distance from the edge to the first visible content |
| 32 to 48 px | Major breaks on wide screens | Header to page title, space between large form columns |

**The parent owns the gap. The panel owns its padding.** Use `gap` on a grid or flex parent. Reset default heading, paragraph and list margins. A row should not need to know which panel follows it.

### Use the dashboard's spacing tokens

```css
/* Mobile first. --inset is one page gutter, not the sum of both sides. */
:root {
  --item-gap: clamp(.625rem, 2.7vw, .75rem);
  --gap: clamp(1rem, 1.45vw, 1.5rem);
  --pad: clamp(1.25rem, 6.4vw, 1.5rem);
  --inset: clamp(1rem, 5.2vw, 1.75rem);
}
@media (width >= 39rem) {
  :root {
    --pad: clamp(1.5rem, 2vw, 2rem);
    --inset: clamp(.875rem, 3.7vw, 1.75rem);
  }
}
@media (width >= 58rem) { :root { --inset: 2.6vw } }
@media (width >= 69rem) { :root { --inset: clamp(1rem, 4vw, 4.5rem) } }

* { box-sizing: border-box }
.shell { max-inline-size: 96rem; margin-inline: auto; padding-inline: var(--inset) }
.dashboard { display: grid; gap: var(--gap) }
.panel { min-inline-size: 0; padding: var(--pad); container-type: inline-size }
```

The minimum protects narrow layouts. The middle value grows with the screen. The maximum stops the layout from spreading too far. The side gutter tightens when the second column first appears.

| Viewport | One gutter | Product gap | Section gap | Main panel padding |
| --- | ---: | ---: | ---: | ---: |
| 320 px | 16.6 | 10 | 16 | 20.5 |
| 375 px | 19.5 | 10.1 | 16 | 24 |
| 390 px | 20.3 | 10.5 | 16 | 24 |
| 768 px | 28 | 12 | 16 | 24 |
| 1024 px | 26.6 | 12 | 16 | 24 |
| 1440 px | 57.6 | 12 | 20.9 | 28.8 |

Metric cards use their own padding. On desktop use `clamp(1.1rem, 1.75vw, 1.75rem)`. On phones start at 24 px on the sides and 22 px above and below. Use 16 px vertically on short phones. Compact comparison tiles use about 14 px.

### Measure what the eye sees

![At 375 px, product tiles sit closer together than the orders panel. The title, divider and avatars align inside the panel.](forma-spacing.png)

At 375 px, the products are about **10 px apart**, the next panel starts **16 px below** them, and its title sits **24 px inside**. The card already groups the orders. It needs more room around its content than the empty strip between panels.

| Earlier problem | Cause | Rule to apply |
| --- | --- | --- |
| About 38 px above “Top products” and 30 px below the tiles | A tall action, carousel padding and section gap all added space | Give the section one gap. Aim for about 25 px from chart edge to visible title and 16 px from tiles to next panel here. |
| Title felt too close to the corner with 20 px inset | The curved corner and bold text made the space feel smaller | Increase the whole main panel to 24 px at 375 px width. Keep all four corners equal. |
| Title appeared too low despite equal CSS padding | The invisible part of a 48 px link and font leading pushed it down | Let the link use surrounding whitespace. Trim heading leading where supported. |
| Too much room below the final badge | Last-row padding sat on top of panel padding | Count the outer space once. Check the last **visible** row after filtering. |
| Price floats far below a short product name | Another tile wraps to an extra line and stretches the whole row | Keep tiles at least `9.75rem` wide where possible. Let the next tile show partly. |

Compare the top of the capital letters, the outer edge of the avatar and the bottom of the badge. Do not measure only the line boxes. A difference of 1 or 2 px is fine when it makes the edges look even.

```css
/* Compact, single-line panel header with room above and below the link. */
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .75rem;
  flex-wrap: wrap;
  margin-block-end: 1.25rem;
}
.panel-head h2 { margin: 0; text-box: trim-both cap alphabetic }
.panel-head .text-link {
  display: inline-flex;
  align-items: center;
  min-block-size: 3rem;
  margin-block: -1rem;
}
```

Use this adjustment only when the link has clear space on both sides. Remove negative margins if the link wraps or another control enters its tap area. Check the fallback without `text-box`, long translations, accents and larger text. Never clip a heading to force alignment.

## 4. Corners

Choose the shape by function first. Then choose the radius. **Every free-standing card has four equal corners.** A neighboring pill, an open summary or a new filter must not change one corner.

| Family | Shape | Use |
| --- | --- | --- |
| Surface | `superellipse(1.4)` with a scaled radius | Cards, image tiles, inputs, textareas, menus, options, chart tooltip, summary tiles |
| Pill | `superellipse(1.14)` with a very large radius | Buttons, navigation, segments, badges, select triggers, text-link hover areas |
| Circle or capsule | Standard round corners | Avatars, status dots, chart points, switch knobs and switch tracks |

A **surface** has a flat edge that flows into the corner. A **pill** needs rounder ends at small heights. Using the card shape on a 54 px tab made it look almost square. A **switch** needs a circular track end because its knob is circular.

### Work from the inside out

1. Pick the radius of the inset rectangle that defines the card. Use 8 px for a general panel and 10 px for product images and summary tiles.
2. Add the distance between the two edges. For a borderless card this is the padding. Include the border width if it sits between the measured edges.
3. Cap the main card's round radius at 32 px. This keeps roomy desktop cards from turning into pills. Use the same result for every corner.
4. Apply smoothing to both rectangles. Multiply their round radii by `1.268` only when the browser supports `superellipse(1.4)`. This keeps the curve close to the circular fallback at 45 degrees.

| Example | Round radius before smoothing | CSS radius with smoothing |
| --- | --- | ---: |
| Phone product tile | 12 px padding + 10 px image radius = 22 px | 27.9 px |
| Orders at 375 px | 24 + 8 = 32 px | 40.6 px |
| Report at 375 px | 24 + 10 = 34 px, capped at 32 px | 40.6 px |
| Dropdown | 6 px inset + 14 px option radius = 20 px | 25.4 px |
| Text field | 14 px | 17.8 px |
| Chart tooltip | 11.2 px | 14.2 px |

The scaled CSS number is the extent of the smooth curve. Do not use it as the radius of an ordinary circle. For example, a 40.6 px circular corner would look much rounder than the Orders reference.

```css
:root {
  --inner-curve: .5rem;
  --corner-scale: 1;
  --card-shape: round;
  --pill: 100rem;
  --pill-shape: superellipse(1.14);
}
@supports (corner-shape: superellipse(1.4)) {
  :root { --corner-scale: 1.268; --card-shape: superellipse(1.4) }
}
.panel {
  border-radius: calc(min(2rem, var(--pad) + var(--inner-curve)) * var(--corner-scale));
  corner-shape: var(--card-shape);
}
.report-panel { --inner-curve: .625rem }
.summary-tile {
  border-radius: calc(var(--inner-curve) * var(--corner-scale));
  corner-shape: var(--card-shape);
}
.btn, .status, .dock, .dock a {
  border-radius: var(--pill);
  corner-shape: var(--pill-shape);
}
```

Browsers without `corner-shape` keep the ordinary `border-radius`. A sheet attached to the viewport rounds only its exposed top corners. A table header rounds the ends of the whole strip. These are joined surfaces, not separate cards.

## 5. Typography

Use **DM Sans Variable** for both body and display text. The preview embeds weights 100 to 1000. Fall back to `system-ui, sans-serif`. Keep `--body-font` and `--display-font` configurable. If a font has only static weights, start with 400, 500 and 600 and compare the result at actual size.

| Role | Size | Weight | Line height / letter spacing |
| --- | --- | ---: | --- |
| Page title, wide | `clamp(1.875rem, 2.65vw, 2.75rem)` | 570 | `1.2` / `-.055em` |
| Page title, phone | `clamp(1.65rem, 7.5vw, 2rem)` | 620 | `1.2` / `-.055em` |
| Panel heading | `clamp(1.15rem, 1.48vw, 1.45rem)` or `1.22rem` on phones | 620 | `1.2` / `-.044em` |
| Metric value | `clamp(1.9rem, 14cqi, 2.8rem)` or `clamp(2rem, 15cqi, 2.55rem)` on phones | 580 | `1.22` / `-.058em` |
| Metric label | 15 to 16 px | 540 | `1.45` / `-.026em` |
| Body | 16 px | 500 | `1.45` / `-.02em` |
| Field value | 16 px | 450 | `1.45` / `-.015em` |
| Button or link | 14 to 14.5 px | 560 | `1.2` to `1.45` / `-.02em` |
| Table or list | 14 to 15 px | 500 to 580 | `1.45` / about `-.02em` |
| Helper text | 13 px | 450 | `1.45` / `-.01em` to `-.02em` |
| Compact badge or dock label | About 12 to 13 px | 560 to 640 | `1.2` to `1.45` |

- `1cqi` is 1% of the nearest query container's inline size. Make the metric a container so its value scales with the space inside that tile.
- Use size to lead, weight to separate, and muted color to support. Keep titles in sentence case. Use `text-wrap: balance` on short headings. Reserve the heaviest weight for the wordmark.
- At 375 px, expect about 28 px for the page title, 19.5 px for panel headings and 40.5 px for the main metric. The value can be larger than the page title.
- Use `font-variant-numeric: tabular-nums` for columns of prices, dates and chart labels. Align prices to the end. Keep decimal precision consistent within each column.
- Use compact type for short, repeated labels. Keep instructions, form input and important errors easy to read. Allow labels to wrap before shrinking text.
- When changing fonts, check the width of “Conversion rate”, a long currency amount and “Back to overview”. Recheck line height, visible padding and letter spacing. Tight tracking is specific to this font.

## 6. Color and contrast

Light is the default. Use `color-scheme: light` at the root and switch it to `dark` for the dark theme. Give native controls the same scheme. Use `light-dark(light, dark)` for paired tokens. In dark mode, raise panels with lighter surfaces. Strong black shadows disappear on dark pages.

| Token or role | Light | Dark | Use |
| --- | --- | --- | --- |
| Desktop canvas | `#f1f3f7` | `#14151d` | Under the header gradients |
| Phone canvas | `#f5f6f9` | `#15161e` | Behind the cards |
| `--panel` | `#ffffff` | `#21232c` | Main surface |
| `--soft` | `#f5f6f8` | `#30323e` | Secondary action, field, inset tile |
| `--ink` | `#19191f` | `#f6f6fa` | Titles, values, main text |
| `--mute` | `#61636e` | `#b8b9c6` | Supporting text on neutral surfaces |
| `--action` | `#1b1b21` | `#fafaff` | Primary action, selected tab, tooltip |
| `--inverse` | `#ffffff` | `#16171d` | Text on `--action` |
| `--primary` | `#8056e7` | `#b296ff` | Main data series |
| `--secondary` | `#be7713` | `#ffc561` | Comparison series |
| `--hover` | `#ebedf1` | `#3c3f4d` | Quiet hover or open trigger |
| `--pressed` | `#dfe2e9` | `#494d5e` | Pressed neutral control |
| `--line` | `#eaeaf0` | `#383a48` | Decorative divider |
| `--focus` | `#4936bb` | `#f9e191` | Keyboard focus |
| `--green` | `#11653c` | `#8ff1bd` | Positive change, delivered |
| `--red` | `#9b382e` | `#ffafa2` | Negative change, error |
| `--accent` | `#6c47e0` | `#7a58f0` | One hero card or confirm action per screen |
| `--accent-ink` | `#ffffff` | `#ffffff` | Text and icons on `--accent` |

**Primary action and primary color are different roles.** Keep the main action near black in light mode and near white in dark mode. Use the configurable accents for data. Changing a brand color must not silently change button contrast or the meaning of success and failure. The accent is a third role. It marks the one thing a screen is about, such as the next scheduled item or the confirm action of a sheet.

### Give color a job

The page stays neutral: the canvas, white panels, the near-black main action and the black active pill. Add color only where it tells someone something. A tint that only decorates competes with the tints that matter.

| Job | Color | Pair it with | Example |
| --- | --- | --- | --- |
| Category | A tone's surface and ink | A word on a chip, tag or event, or an icon on a tile | Post blue, story pink, video peach, page change lime, agent run lavender, holiday yellow |
| Status | A status tone | A word and an icon on a badge | Ready in green with a check, waiting in amber with a clock, stopped in red with a cross |
| Attention | A tinted card | A title, the reason and one next action | A reply waits for approval. A job stopped. A usage limit paused an agent. |
| Hero | `--accent` with `--accent-ink` | A title and one action | The next scheduled post, the approve button of a sheet |
| Identity | A tone derived from the name | Initials in the tone's ink | Avatars without a photo |

1. **Never let color stand alone.** Print the word. Add an icon to a status, since a check, a clock and a cross differ without color. A dot or a stripe only repeats what the text says.
2. **Keep neutral surfaces as the base.** Tint small things: chips, badges, icon tiles, avatars and calendar events. Tint at most three attention cards at the top of a page. Keep forms, tables, charts and long text on neutral panels.
3. **Use one saturated hero per screen.** Fill one hero card or the confirm button of one sheet with the accent. A current-time line or event dots may share it when they mark the same thing. Keep the main page action near black. Never place two accent fills side by side.
4. **Keep status and category apart.** Green, amber and red mean ready, waiting and stopped. Blue also means information. Give categories tones in this order: blue, pink, peach, lime, lavender, yellow, sky, mint. Avoid green, amber and red for categories on screens that show status.
5. **Give each meaning one tone across the product.** A category keeps its tone in chips, calendar events, list tiles, filters and attention cards. An attention card takes its status tone when something stopped or waits, otherwise the tone of what it is about.
6. **Pick text for the surface.** Use the tone's ink for short labels and icons. Use `--ink` for titles and values on tinted cards and `--mute` for supporting text. Never put text on a solid color.
7. **Draw marks in solid.** Dots, stripes, bars and the edge of a row that needs attention use the solid color. The edge color is decorative. Use it for a dashed pending outline or a divider inside a tinted card.
8. **Keep shapes in forced colors.** System colors replace every tint. Give each tinted surface a 1 px `CanvasText` border and keep its words and icons. Marks that read the tone roles turn `CanvasText`.

### Tones

Set `data-tone` on an element to resolve four roles there: `--baui-tone-surface`, `--baui-tone-edge`, `--baui-tone-ink` and `--baui-tone-solid`. Components with a `tone` prop set the attribute. The status names `success`, `warning`, `danger`, `error` and `info` resolve to green, amber, red, red and blue. Each pair is light / dark.

| Tone | Surface | Ink | Solid | Edge | Typical meaning |
| --- | --- | --- | --- | --- | --- |
| `blue` | `#e6efff / #273a5b` | `#345799 / #b9d3ff` | `#3f6fd1 / #7ea9ff` | `#9fbcef / #4a6698` | Information, first category |
| `sky` | `#dbf0fb / #1c3a4a` | `#145a7a / #a6dcf7` | `#1f84b8 / #5cc2f0` | `#8fcbe8 / #3b6c84` | Category |
| `mint` | `#c8efdf / #204639` | `#11604a / #9ce9cc` | `#1f8f69 / #4fd3a4` | `#7fcfae / #3f7a63` | Category |
| `green` | `#ddf8eb / #183d37` | `#11653c / #8ff1bd` | `#22914f / #5ad98f` | `#8fd5b0 / #3a7360` | Ready, on track, delivered |
| `lime` | `#e7f5c0 / #2e3a15` | `#46600a / #cdea8a` | `#5f8a0e / #a6d44a` | `#aacf5c / #5c7228` | Category |
| `yellow` | `#fbf0b8 / #423a12` | `#665300 / #f4de78` | `#9c7f00 / #e2c43a` | `#dcc45a / #7a6a22` | Category |
| `amber` | `#fff1cf / #4e3d23` | `#83510b / #ffda90` | `#b06f05 / #f2b04a` | `#ecc271 / #8a6a34` | Waiting, paused, warning |
| `peach` | `#ffe0c7 / #533528` | `#8a4214 / #ffc9a3` | `#c45f1c / #ff9a5c` | `#f2a877 / #93603f` | Category |
| `pink` | `#fcdde8 / #4d2537` | `#982a57 / #ffb4d0` | `#d1407a / #ff82b0` | `#ec9ab9 / #8c4766` | Category |
| `red` | `#fde4e1 / #4a2a2c` | `#9b382e / #ffafa2` | `#cf3f30 / #ff7b69` | `#e7a49b / #8a4f4a` | Stopped, failed, error |
| `lavender` | `#e6defe / #393254` | `#5233b0 / #cdbcff` | `#7a52e6 / #a68bff` | `#a891f2 / #6c5a9e` | Category, focus or tip |

- Map each category to a tone once, in data. Pass the same tone to its chip, event, tile and filter.
- Let an avatar derive a stable tone from a name. Set the tone when a person already has a color elsewhere.
- Recolor a tone in your own stylesheet, for example `[data-tone="pink"] { --baui-tone-surface: … }`. Rules outside the `baui` layer win. Measure every pair again.

### Theme and type defaults

Load the variable font before comparing line breaks. This example uses a theme attribute so a page or an individual section can opt into dark mode. The preview uses the checked state of its theme switch.

```css
:root {
  color-scheme: light;
  --body-font: 'DM Sans', system-ui, sans-serif;
  --display-font: var(--body-font);
  --primary: light-dark(#8056e7, #b296ff);
  --secondary: light-dark(#be7713, #ffc561);
  --ink: light-dark(#19191f, #f6f6fa);
  --mute: light-dark(#61636e, #b8b9c6);
  --panel: light-dark(#fff, #21232c);
  --soft: light-dark(#f5f6f8, #30323e);
  --action: light-dark(#1b1b21, #fafaff);
  --inverse: light-dark(#fff, #16171d);
  --focus: light-dark(#4936bb, #f9e191);
}
[data-theme="dark"] { color-scheme: dark; color: var(--ink) }
body {
  margin: 0;
  font: 500 1rem/1.45 var(--body-font);
  letter-spacing: -.02em;
  color: var(--ink);
  background: light-dark(#f5f6f9, #15161e);
}
button, input, textarea, select { font: inherit; color: inherit }
h1, h2 { font-family: var(--display-font); line-height: 1.2; text-wrap: balance }
h1 { font-size: clamp(1.65rem, 7.5vw, 2rem); font-weight: 620; letter-spacing: -.055em }
h2 { font-size: 1.22rem; font-weight: 620; letter-spacing: -.044em }
@media (width >= 39rem) {
  h1 { font-size: clamp(1.875rem, 2.65vw, 2.75rem); font-weight: 570 }
  h2 { font-size: clamp(1.15rem, 1.48vw, 1.45rem) }
}
.panel { background: var(--panel); box-shadow: var(--shadow) }
:focus-visible { outline: .19rem solid var(--focus); outline-offset: .2rem }
```

### Background and metric colors

- Desktop: fade pale blue from the top left, lavender from the center and peach from the top right into the canvas. Keep the strongest color behind the header. Leave reading surfaces solid.
- Phone: use one vertical wash from `#eeeffa` or `#1e1f2d` to transparent over `22rem`. This keeps the small header quiet.
- Metric tones in reading order: lavender `#dfd4ff / #393254`, mint `#c8efdf / #204639`, peach `#ffe0c7 / #533528`, blue `#cee5ff / #233c5d`. Each pair is light / dark.
- Start each tile at `color-mix(in srgb, var(--tone) 57%, var(--panel))`. End at `var(--tone)` along a `122deg` gradient. Use `--ink` for its label and value. Put the delta on a small 72% panel tint.
- Pair Delivered with a green tint, Pending with amber and Shipped with blue. Always print the word. Pair change colors with an arrow and an accessible direction such as “Down 2.1% from the previous period”.

### Check the actual pair

Use [WCAG 2.2](https://www.w3.org/TR/WCAG22/) AA as the floor. Aim for at least **4.5:1 for all normal text**, including helper text, placeholders, badges and small chart labels. Large text can use **3:1** at 24 CSS px regular or about 18.7 px bold. Treat medium weights as regular. Use **3:1** for essential icons, control boundaries, state indicators and chart marks against adjacent colors.

| Pair calculated from the tokens | Light | Dark | Decision |
| --- | ---: | ---: | --- |
| Ink on panel | 17.50:1 | 14.52:1 | Main reading text |
| Muted on panel | 5.97:1 | 8.05:1 | Secondary labels |
| Muted on soft | 5.52:1 | 6.53:1 | Field hints |
| Inverse on action | 17.14:1 | 17.19:1 | Filled buttons and selections |
| Secondary on panel | 3.60:1 | 10.00:1 | Works for a line on the panel. Use neutral text for its legend. |
| Divider on panel | 1.20:1 | 1.39:1 | Decoration only |
| Tone ink on its surface, worst tone | 5.79:1 | 6.96:1 | Labels and icons on tints |
| Muted on a tone surface, worst tone | 4.62:1 | 5.35:1 | Supporting text on attention cards |
| Tone solid on panel, worst tone | 3.85:1 | 5.78:1 | Dots, stripes and bars |
| Tone solid on its surface, worst tone | 3.25:1 | 4.41:1 | Marks inside tinted cards |
| Tone edge on panel, worst tone | 1.68:1 | 2.39:1 | Decoration only |
| Accent ink on accent | 5.81:1 | 4.69:1 | Hero card and confirm action |

1. Measure the foreground against the surface directly beneath it. For a gradient, check both ends and the area behind the text. For glass, scroll light, dark and colorful content under each label.
2. Use the worst result. Light-mode `--mute` on the lavender endpoint is only **4.26:1**. Use `--ink` there (**12.50:1**). Never round a failing value up to a pass.
3. If a boundary is needed to find a field, give it a 3:1 edge. The soft field fill against a white panel is only **1.08:1**. A decorative line or shadow cannot carry that job.
4. Check default, hover, pressed, selected, focus and error states in both themes. Check chart strokes over fills as well as plain panels. Use words, position, shape or a dash pattern alongside color.
5. If a pair fails, first change the foreground token, then the surface or opacity. Keep the type readable. Recheck after every theme override.

## 7. Shadows and glass

Ask **what is above what?** A shadow should explain a layer. First see whether a change of fill and a gap already show the boundary.

| Layer | Use | Treatment |
| --- | --- | --- |
| Flat | Buttons, selected segments, tabs, badges, fields, switches, list rows, nested tiles | No shadow. Show state with fill, text, position or a focus ring. |
| Resting | Main panel, desktop navigation shell, desktop header icon surface | Very faint cool shadow. The surface should read before the shadow. |
| Floating dock | Fixed mobile navigation over scrolling content | Three soft layers with negative spread. No outline around the dock. |
| Temporary overlay | Menus, popovers, select picker, settings sheet | Wider shadow, solid surface and quiet edge. Keep the trigger visible where possible. |
| Small callout | Chart tooltip | Short local shadow. Place it close to its data point. |

```css
:root {
  --shadow: 0 2px 5px #302e5203, 0 8px 28px #302e5204;
  --dock-shadow:
    0 1px 3px -1px light-dark(#34346209, #08091b18),
    0 4px 12px -4px light-dark(#3434620e, #08091b24),
    0 10px 28px -10px light-dark(#34346210, #08091b28);
  --floating-shadow:
    0 3px 8px #14133108, 0 14px 42px light-dark(#1717331a, #07070b66);
  --tooltip-shadow: 0 3px 7px #18142014;
}
```

- Read each layer as horizontal offset, vertical offset, blur, optional spread and color. Light comes from above. Keep horizontal offset at zero. Increase vertical offset and blur together.
- Use a small close shadow for contact and a broad faint one for distance. A negative spread pulls a broad layer inward. If a gray halo appears above or beside the object, reduce opacity and spread before increasing blur.
- Match the tint to the canvas. The last two digits in an eight-digit hex color set opacity. For example, `#34346210` is about 6% opaque. Several faint layers add up.
- Skip the outer shadow on pastel metric tiles. Give the transparent illustration a tinted `filter: drop-shadow()` so it follows the object. Avoid a rectangular shadow around the image file.
- Never lift an item just because it is selected or hovered. In particular, keep the chart switcher flat. Do not animate a stack of shadows.

### Floating navigation

![Dark mobile dock with a bright selected tab, gently rounded ends and an even inset](forma-nav-dark.png)

At 375 px, use a 19.5 px page gutter and about 10 px on each side of the dock. The dock extends beyond the cards. Its four tabs share the width. Give it 6 px padding, 2 px gaps, 54 px tab height and 66 px total height. Place 20 px icons over 12 px labels. Keep a 16 px bottom gap or the device safe area, whichever is larger.

```css
.dock {
  --mute: light-dark(#2d2e40, #f6f6ff);
  background: var(--panel);
  box-shadow: var(--dock-shadow);
}
@supports (backdrop-filter: blur(1px)) {
  @media (not (prefers-reduced-transparency: reduce)) and
         (not (prefers-contrast: more)) and (not (forced-colors: active)) {
    .dock {
      background: linear-gradient(to bottom,
        light-dark(#ffffff96, #414456a6),
        light-dark(#f8f9ff99, #242637b3) 40%,
        light-dark(#f0f3ffac, #191a29bf));
      backdrop-filter: blur(13px) saturate(175%);
    }
  }
}
```

- Let a soft hint of passing color show through. Text and icons on the dock stay opaque. Use a translucent **background**, never opacity on the whole navigation.
- Fade only the bottom edge of the page behind the dock. A second full-height wash plus a nearly opaque fill hid the glass in earlier versions. If background text is readable through the dock, increase the tint or blur.
- Check over product photos, plain white space and the dark Show summary button. If labels lose contrast, strengthen the fill. Use a solid panel for reduced transparency, high contrast or missing filter support.
- Reserve `5.25rem + bottom gap` in page padding and scroll padding. At the normal phone size this is 100 px. Make sure the final action and keyboard focus can scroll clear of the dock.

### Other navigation modes

- **Automatic** is the default. **Top** scrolls with the page. **Sticky top** starts transparent. Reveal the glass over the first 32 px of scroll and clear it again at the top. Use `blur(20px) saturate(145%)` and a light bottom divider. With reduced motion, change state immediately.
- **Sidebar** reserves its width plus a gap. Start at `12.5rem`, collapse to an icon rail below `76rem` and keep accessible names. Reflow the content when the rail takes space.
- **Sticky bottom** is available at any width. Center it on wide screens. Use the floating dock on phones. Avoid showing two navigation bars at once.
- Put the layout picker behind the gear on desktop and under the avatar on phones. On phones use a bottom sheet. Keep the options stationary while changing the layout.

## 8. Controls and feedback

![Report controls with circular switch ends, a soft Reset button and one high-contrast action](forma-controls.png)

### Choose the control

| Task | Pattern |
| --- | --- |
| Perform the main action | Filled `--action` button with `--inverse` text. Use a verb and an object. |
| Reset or cancel | Soft secondary button. Keep it apart from the primary button. |
| Navigate to more data | Text link with a small arrow. Give repeated “View all” links a specific accessible name. |
| Choose one of two views | Radio group in a soft segmented track. One flat filled segment, 4 px inset, about 5 px gap. |
| Set one independent on/off value | Labeled switch with a round knob. Make the whole row clickable. |
| Choose a period or filter | Native select with a stable trigger width, a chevron and an optional leading icon. |
| Reveal contextual content | Button and anchored popover. Use a modal dialog only when the user must finish or dismiss a task first. |

### States and sizing

- Default to 44 px high for desktop actions and 48 px for phone actions. Compact desktop chart segments can be smaller. Give coarse pointers at least 44 px here. A 20 px icon can sit inside a 48 px target.
- Use about 20 px horizontal padding on desktop buttons and 16 px on phones. Leave space between neighboring controls so hover fills and focus rings remain distinct.
- On hover-capable devices, use a soft gray fill and stronger text. The main button gets a small tone change. Use the pressed fill on contact. Keep each control's size and position stable.
- Use an outline for **keyboard focus**, not hover. Start with `outline: .19rem solid var(--focus)` and `.2rem` offset. Inset the ring if an overflow container would cut it off. A focused field uses a 2 px ring at its edge.
- Keep the active destination or checked segment filled even while hovering elsewhere. Expose the state with native input state or `aria-current` for navigation. Never rely on fill alone.
- Transition colors over 140 ms and switch movement or chevrons over 160 ms, only with `prefers-reduced-motion: no-preference`. Avoid scale changes, bouncing and layout movement.

### Switch geometry

Keep the track and knob concentric at either end. The dashboard uses a **42 × 24 px track, 18 px knob and 3 px inset**. The knob travels 18 px. Its circular edge should leave the same gap at the top, side and bottom. The label row is about 51 px high on phones.

```css
.switch {
  --track-width: 2.625rem;
  --track-height: 1.5rem;
  --track-inset: .1875rem;
  appearance: none;
  display: grid;
  flex: none;
  align-items: center;
  inline-size: var(--track-width);
  block-size: var(--track-height);
  padding: var(--track-inset);
  border: 0;
  border-radius: var(--pill);
  corner-shape: round;
  background: light-dark(#838591, #707382);
}
.switch::before {
  content: '';
  inline-size: calc(var(--track-height) - 2 * var(--track-inset));
  aspect-ratio: 1;
  border-radius: 50%;
  background: white;
}
.switch:checked { background: var(--action) }
.switch:checked::before {
  translate: calc(var(--track-width) - var(--track-height));
  background: var(--inverse);
}
@media (forced-colors: active) {
  .switch { appearance: auto }
  .switch::before { display: none }
}
```

Use `<label>Revenue <input class="switch" type="checkbox" role="switch"></label>`. Keep the label stable and let the checked state speak for itself. For right-to-left layouts, mirror the travel direction. Derive the knob size from the track rather than stretching a grid child to fill the available width.

### Forms, selects and overlays

- Put a visible label above each field, about 7 px away. Leave about 18 px between fields. Use 12 to 13 px vertical and 16 px horizontal padding. A placeholder gives an example, never the only label.
- Keep related short fields side by side when they fit. Let Notes span both columns. Use `field-sizing: content` with a minimum height, maximum height and manual resize fallback.
- Below `46rem` of inner width stack options under fields. Below `30rem` stack fields. Below `17rem` stack full-width action buttons. Put the result directly below the action. If no options are selected, explain how to get a result.
- Size the select for the longest expected value. Opening it or choosing a shorter value must not shift the page. Style `::picker(select)` behind a feature query. Keep the native picker as fallback.
- In the picker use 6 px padding, a 10 px gap to the trigger, a soft selected row, a checkmark and a visible keyboard focus state. Constrain its height and let long lists scroll.
- Anchor notifications and profile panels to their own triggers. Allow a viewport gutter and internal scrolling. Check both top corners, Escape, outside dismissal and focus return. Avoid a detached panel at the page origin.
- Show errors next to the field with a clear correction. Connect help and error text with `aria-describedby`. Keep typed values after a failed action. Provide a text explanation for an empty result.

## 9. Data and images

### Charts

![Revenue detail with a flat chart switcher, solid purple line, dashed comparison and a single peak label](forma-tooltip.png)

- Draw the main trend with a 3 px solid primary stroke and round caps. Use a 2.3 px secondary stroke with a `5 6` dash pattern for the comparison. Keep strokes stable when resizing the SVG.
- Fade the main series fill from 24% to 1.5% opacity. Keep grid lines faint and dashed, with a solid baseline. Avoid vertical grids behind every date.
- Label only enough ticks to read the scale. Below `36rem` of chart width, move the legend to a new row and remove minor dates. Preserve the period and units.
- In the detailed line view, give one important point a marker, a guide and a compact value label. Hide that label in bar view. Avoid a permanent badge on every point.
- Give the chart a text summary with period, value, comparison and peak. Provide exact data in a table with a caption and headers. Interactive tooltips must also work from focus and touch. Keep required information available without hovering.

### Lists and tables

- Use one quiet header strip, about 15 px vertical cell padding, 16 px horizontal padding and hairline row separators. Skip heavy grids, alternating shadows and a separate card for every record.
- On wide screens, show order ID, customer, product, date, status and amount. Under `57rem` of table container width, reduce cell padding and drop the date from the compact view. Keep the date available in details when it matters.
- Under `44rem`, reflow records into compact rows. Keep table headers available to assistive technology. On typical phones put customer and price on the first line, then order ID, product and status. Below `15.5rem` inside, use an extra line.
- Keep 32 px circular avatars aligned with names. Use a colored dot and a short word for status. Align names and prices even when another row wraps. Keep filtered and empty results understandable.
- For products, use an image, name, muted units sold and a stronger price. Desktop uses a short list with about 54 px thumbnails. Phone tiles use 12 px padding, an 80 px image area and a common price baseline.

### Illustration and icons

- Give each headline metric one simple 3D object in a related hue. Use soft highlights from above and a faint tinted shadow. Put it at the lower right, about one third of the tile width on phones. Shrink the object before it competes with the value.
- Use `object-fit: contain` for products and `cover` for portraits. Reserve the image area before loading. Use empty alt text when adjacent text already identifies the image.
- Use open line icons, `currentColor`, round caps and joins. Start at 20 px with a 1.75 stroke on a 24-unit canvas. Use 16 to 18 px icons with short labels. Give icon-only controls an accessible name and hide decorative SVGs from screen readers.

## 10. Build a new component

**Example: a stock alert panel.** Start with a title, “View all” and three rows. In each row put the product name and remaining quantity first. Put the supplier and a written status second. Use the Orders panel's padding and radius. Align quantities at the end. Let an amber badge carry the warning. Keep the rest of the panel neutral. Put filters and bulk actions in the full view.

1. Choose an existing pattern by task. Reuse the panel, row, badge and link styles. Add a new token only if a repeated role is missing.
2. Define each visual role once. Share CSS custom properties with the TypeScript React library. Expose token names and CSS references to consumers. Keep the theme values in one source so a nested theme also works.
3. Keep `--primary`, `--secondary`, `--body-font` and `--display-font` configurable. Pair overrides with a dark value and check every surface they touch.
4. Use semantic HTML first: landmarks, a skip link, headings, links for navigation, buttons for actions, lists, `dl` for metrics, tables, labeled inputs, `fieldset` and `legend` for groups.
5. Prefer native behavior and CSS: Grid, Flexbox, `clamp()`, container queries, `:has()`, `:focus-visible`, `:target`, Scroll Snap, `popover` and anchor positioning. Use JavaScript only when HTML and CSS cannot provide the required behavior. Preserve native keyboard and focus behavior in React.
6. Make enhancements optional. Check ordinary corners, a solid dock, native selects and a resizable textarea without advanced CSS. Keep every task available when an effect is missing.

## 11. Review a screen

Review at actual size first. Then zoom in to inspect the details. Compare with [dashboard.html](dashboard.html) using the same viewport and theme.

| Check | Pass condition |
| --- | --- |
| First glance | The page purpose, leading value and next action are clear. Secondary controls do not compete with them. |
| 320 px, 375 × 667, 390 × 844 | The body fits. Labels stay readable. A hint of the next tile appears. The last action scrolls above the dock. |
| 768, 1024 and 1440 px | Columns change before content collides. Narrow panels still work with the sidebar. Large panels do not stretch a short list into empty space. |
| Spacing | Inspect visible edges, not just boxes. Compare product gap, section gap and Orders inset against the spacing table. Repeat with one filtered row. |
| Corners | All four card corners match. Opening a summary leaves them stable. Check first and last dock tabs and both switch positions. |
| Depth | Cards separate quietly. Selected controls stay flat. The dock picks up color without showing readable text underneath. Popovers stay anchored. |
| Type and data | Try long names, a large amount, zero, a negative change, a long date and no results. Values remain associated with their labels. |
| Contrast | Check both themes and the worst background under translucent controls. Check focus, selected, pressed and error states. |
| Keyboard and touch | Tab order follows reading order. Focus stays visible. Space, Enter, arrows and Escape work where expected. A tap alternative exists for swiping. |
| Accessibility | Check names, roles, values, chart summaries and table headers with a screen reader. Check 200% text size, narrow reflow, forced colors, reduced motion and reduced transparency. |

### Further reading

- [Atlassian: spacing and optical adjustment](https://atlassian.design/foundations/spacing) and [Carbon: spacing and stacking](https://carbondesignsystem.com/building-blocks/foundations/spacing/overview/) explain grouping and gap ownership.
- [Utopia: fluid space](https://utopia.fyi/space/calculator) helps choose minimum and maximum spacing.
- [Cloud Four: nested corners](https://cloudfour.com/thinks/the-math-behind-nesting-rounded-corners/) and [OrgPad: squircles](https://orgpad.info/blog/squircles) explain inset geometry and smooth curves.
- [Josh Comeau: designing shadows](https://www.joshwcomeau.com/css/designing-shadows/), [Tobias Ahlin: layered shadows](https://tobiasahlin.com/blog/layered-smooth-box-shadows/) and [web.dev: backdrop filters](https://web.dev/articles/backdrop-filter) cover depth and glass.
- [W3C: carousels](https://www.w3.org/WAI/tutorials/carousels/), [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) give accessibility checks.
- [Modern CSS](https://github.com/mikezupper/modern-css-skill) and [Modern CSS and HTML](https://github.com/kemiljk/modern-css-html) are starting points when choosing native features.
