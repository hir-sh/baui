# Design checks

Every Forma rule in [the design rules](../ref/design-rules.md) falls into one of three groups. **Write time** rules are rejected by `pnpm run lint:css` (stylelint) or `pnpm run architecture` before anything renders. **Rendered** rules are measured in the built Storybook by the visual review in `tools/visual/` or by browser specs in `e2e/`. Both run in `pnpm run verify`. **Judgment** rules have no reliable measurement, so the reviewer checks them with the list in [visual review](../.agents/skills/forma-design/references/visual-review.md). If a rule can be checked, it fails verify; the rest is on the reviewer list.

The visual review runs `storybook:check` on every Playground at 390 light, 1440 dark, 320 dark RTL and 375 at 200% text. Browser specs run through `pnpm run test:browser`. Where a row names two groups, the first part is measured and the second is not. Each component folder also gets `compare.html`, which puts every capture beside the nearest Forma screenshot at the same scale for the judgment review.

## Corners by construction

A surface declares two tokens from `src/tokens/shape.css`. `--baui-shape-inset` is its padding and border up to the nearest inner shape. `--baui-shape-inner` is that shape's round radius. It defaults to `--baui-inner-curve` (8px) and has named curves such as `--baui-curve-tile` (10px). Then `border-radius: var(--baui-surface-radius)` gives min(2rem, inset + inner) × 1.268 where `superellipse(1.4)` is supported. A pill group around pills, such as a dock or a segment track, uses `var(--baui-group-radius)` with the pill shape instead: the plain inset + inner, so it stays concentric with its pills when it wraps.

```css
.baui-row {
	--baui-shape-inset: var(--baui-space-8);
	--baui-shape-inner: var(--baui-curve-tile);
	padding: var(--baui-space-8);
	border-radius: var(--baui-surface-radius);
	corner-shape: var(--baui-card-shape);
}
```

## Hierarchy and density

| Rule                                                                  | Group    | Check                                                 |
| --------------------------------------------------------------------- | -------- | ----------------------------------------------------- |
| Order the page as context, answer, explanation, evidence, work        | Judgment | Reviewer list                                         |
| Give each page one `h1`                                               | Judgment | Reviewer list                                         |
| Lead each tile with its value, then label and change                  | Judgment | Reviewer list                                         |
| Place information by its relationship to the screen or result         | Judgment | Reviewer list                                         |
| Offer one clear next action per group                                 | Judgment | Reviewer list                                         |
| Use a card only when its contents answer one question                 | Judgment | Reviewer list                                         |
| Spend strong color in one area at a time                              | Judgment | Reviewer list                                         |
| Share left edges for labels and right edges for amounts               | Judgment | Reviewer list                                         |
| Keep an active filter visible and clearable                           | Judgment | Reviewer list                                         |
| When crowded, cut decoration first and protect text, padding and taps | Rendered | axe `target-size`, overflow. Judgment: what to cut    |
| When empty, look for stacked margins and stretched lists              | Rendered | Spacing: no default block margins. Judgment: the rest |

## Layout

| Rule                                                                  | Group    | Check                                           |
| --------------------------------------------------------------------- | -------- | ----------------------------------------------- |
| Design the narrow layout first, then add columns                      | Judgment | Reviewer list                                   |
| Columns and page layout follow the viewport table                     | Judgment | Reviewer list                                   |
| Navigation position follows the viewport                              | Judgment | Reviewer list                                   |
| Center the page within 96rem and let the background reach the edges   | Judgment | Reviewer list                                   |
| Keep long content from widening grids; let headings and actions wrap  | Rendered | Page overflow at every size                     |
| Panel contents respond to panel width with container queries          | Judgment | Reviewer list                                   |
| Reduce top space and chart height on short phones                     | Judgment | Reviewer list                                   |
| Scroll horizontally only inside a carousel or table; page fits at 320 | Rendered | Page overflow at 320; browser overflow check    |
| Phone header holds only brand, theme, notifications and avatar        | Judgment | Reviewer list                                   |
| Show one large metric with a hint of the next                         | Judgment | Reviewer list                                   |
| Swipe areas use native scroll snap, no auto-advance                   | Judgment | Reviewer list                                   |
| Swiped items are reachable without swiping and by keyboard            | Rendered | axe in browser specs. Judgment: tap alternative |
| Phone chart is one line with a Details link                           | Judgment | Reviewer list                                   |
| Show three recent orders and keep an active filter visible            | Judgment | Reviewer list                                   |

## Spacing

| Rule                                                           | Group      | Check                                            |
| -------------------------------------------------------------- | ---------- | ------------------------------------------------ |
| Pick distances by relationship on a 4px rhythm                 | Rendered   | Spacing: gap scale. Judgment: which relationship |
| Gaps are scale tokens, not literal lengths                     | Write time | architecture `theme-value`                       |
| Flex and grid gaps match the scale at the current viewport     | Rendered   | Spacing: gap scale at every capture size         |
| The parent owns the gap; the panel owns its padding            | Rendered   | Spacing: gap scale. Judgment: who owns it        |
| Reset default heading, paragraph and list margins              | Rendered   | Spacing: no default block margins                |
| Use fluid spacing tokens for gutter, gap and padding           | Write time | architecture `unknown-token` and `theme-value`   |
| Metric cards use their own padding values                      | Write time | architecture `theme-value`. Judgment: the values |
| Measure visible edges, not boxes                               | Judgment   | Reviewer list                                    |
| Count each gap once; no stacked margins                        | Judgment   | Reviewer list                                    |
| Give a section one gap above its title and one below its tiles | Judgment   | Reviewer list                                    |
| Keep product tiles wide enough that prices share a baseline    | Judgment   | Reviewer list                                    |
| Check the last visible row after filtering                     | Judgment   | Reviewer list                                    |
| Offset a tall link with negative margin only if space allows   | Judgment   | Reviewer list                                    |
| Optical title position inside the panel corner                 | Judgment   | Reviewer list                                    |

## Corners

| Rule                                                                   | Group    | Check                                             |
| ---------------------------------------------------------------------- | -------- | ------------------------------------------------- |
| Every free-standing card has four equal corners                        | Rendered | Corners: equal corners                            |
| A neighbor, open summary or filter must not change a corner            | Rendered | Corners: equal corners. Judgment: after opening   |
| Joined surfaces round only their exposed corners                       | Rendered | Corners: square corner meets neighbor or viewport |
| Radius is inset plus inner radius, capped at 2rem                      | Rendered | Corners: inside-out radius, ±1px                  |
| A shape in a line of text, like a key cap, does not set the inset      | Rendered | Corners: inside-out radius skips it               |
| Pill groups follow their inner pills and knobs                         | Rendered | Corners: inside-out radius                        |
| Surface radius comes from shape tokens                                 | Rendered | Corners: inside-out radius. Judgment: token use   |
| Radii are `0`, `50%`, `inherit`, pill or surface radius                | Rendered | Corners: family and inside-out radius             |
| Never redeclare the surface radius                                     | Judgment | Reviewer list                                     |
| Shape inset and inner take only tokens                                 | Judgment | Reviewer list                                     |
| Text fields use the 14px field radius                                  | Rendered | Corners: field radius                             |
| A select is a pill, but in a labeled `Field` it takes the field radius | Rendered | Corners: select trigger, field radius             |
| Pills above 3.5rem only on navigation and control groups               | Rendered | Corners: pill height                              |
| Surfaces use `superellipse(1.4)`, pills `superellipse(1.14)` or round  | Rendered | Corners: shape                                    |
| Circles, knobs and switch tracks use round corners                     | Rendered | Corners: shape                                    |
| Without `corner-shape`, plain `border-radius` still looks right        | Rendered | Corners run with and without support              |

## Typography

| Rule                                                             | Group      | Check                                             |
| ---------------------------------------------------------------- | ---------- | ------------------------------------------------- |
| Body and display use the configurable DM Sans font tokens        | Write time | architecture `theme-value` (font-family)          |
| Size, weight, leading and tracking follow the role table         | Write time | architecture `theme-value`. Judgment: right role  |
| Font sizes use `rem`, never px                                   | Write time | stylelint px `font-size`                          |
| Keep the browser's default root size                             | Write time | stylelint px `font-size`                          |
| Size leads, weight separates, muted color supports               | Judgment   | Reviewer list                                     |
| Titles in sentence case; balance short headings                  | Judgment   | Reviewer list                                     |
| Metric value scales with its tile through `cqi`                  | Judgment   | Reviewer list                                     |
| Tabular numerals, end-aligned prices, steady decimals            | Judgment   | Reviewer list                                     |
| Compact type for repeated labels; instructions stay easy to read | Judgment   | Reviewer list                                     |
| Let labels wrap before shrinking text                            | Rendered   | Overflow at 375 and 200% text. Judgment: wrapping |
| After a font change, recheck the long reference strings          | Judgment   | Reviewer list                                     |

## Color and contrast

| Rule                                                                                             | Group      | Check                                                                                       |
| ------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------- |
| Light is default; dark sets `color-scheme` for native controls too                               | Rendered   | Theme check: color-scheme and ink color                                                     |
| Colors are tokens, never literals, color functions or names                                      | Write time | architecture `theme-value`                                                                  |
| Token values come in light and dark pairs                                                        | Judgment   | Reviewer list                                                                               |
| In dark mode, raise panels with lighter surfaces                                                 | Judgment   | Reviewer list                                                                               |
| The main page action stays near black, apart from accent and data                                | Judgment   | Reviewer list                                                                               |
| Overrides of accents and fonts need a dark pair and a surface check                              | Judgment   | Reviewer list                                                                               |
| The page is flat; tinted tiles have a soft gradient                                              | Judgment   | Reviewer list                                                                               |
| Status pairs its tone with a word and an icon                                                    | Judgment   | Reviewer list. Color: a tint needs a word or an icon                                        |
| Normal text reaches 4.5:1, large text 3:1                                                        | Rendered   | axe `color-contrast`                                                                        |
| Essential icons reach 3:1                                                                        | Rendered   | Icon stroke and notice-icon contrast                                                        |
| Control boundaries and chart marks reach 3:1                                                     | Judgment   | Reviewer list                                                                               |
| Measure over gradients, glass and images; use the worst result                                   | Judgment   | Reviewer list: manual entries                                                               |
| Check every state in both themes                                                                 | Rendered   | `color-contrast` in both themes. Judgment: pressed, error                                   |
| Failing pairs: change foreground first, then surface                                             | Judgment   | Reviewer list                                                                               |
| Focus color has its own token                                                                    | Rendered   | Focus visible on every control                                                              |
| Text on a tone uses its ink, `--baui-ink` or `--baui-mute`, never surface, edge, solid or accent | Write time | stylelint `declaration-property-value-disallowed-list` on `color`                           |
| `--baui-accent-ink` colors text, icons and choice controls, never other fills, borders or lines  | Write time | stylelint `declaration-property-value-disallowed-list` on backgrounds, borders and outlines |
| Every tone ink reaches 4.5:1 on its surface and the panel; solids reach 3:1, both themes         | Write time | `tests/tokens.test.ts`                                                                      |
| Never put text on a solid color                                                                  | Rendered   | Color: text on a solid tone                                                                 |
| Never let color stand alone: a tint carries a visible word or an icon                            | Rendered   | Color: tint without a word or an icon. Judgment: the right word                             |
| One saturated hero or confirm action per screen                                                  | Rendered   | Color: accent fills a rem across, counted per capture                                       |
| Tinted surfaces keep a 1px `CanvasText` border in forced colors                                  | Rendered   | Color: border with forced colors active                                                     |
| Keep neutral surfaces as the base; at most three attention cards                                 | Judgment   | Reviewer list                                                                               |
| Keep status and category tones apart; one tone per meaning                                       | Judgment   | Reviewer list                                                                               |

## Shadows and glass

| Rule                                                                  | Group      | Check                                       |
| --------------------------------------------------------------------- | ---------- | ------------------------------------------- |
| A shadow explains a layer; try fill and gap first                     | Judgment   | Reviewer list                               |
| Flat items carry no shadow                                            | Judgment   | Reviewer list                               |
| Resting, dock, overlay and callout shadows use their own tokens       | Write time | architecture `theme-value` (shadows)        |
| Light from above, zero horizontal offset, layered faint shadows       | Write time | architecture `theme-value` (shadows)        |
| Tint shadows to match the canvas                                      | Judgment   | Reviewer list                               |
| Pastel metric tiles skip the box shadow; art gets `drop-shadow()`     | Judgment   | Reviewer list                               |
| Never lift on hover or select; do not animate shadows                 | Write time | stylelint `transition: all`. Judgment: lift |
| Dock size, padding and gaps follow the reference                      | Judgment   | Reviewer list                               |
| Dock glass is a translucent background, text stays opaque             | Judgment   | Reviewer list                               |
| Fade only the page bottom behind the dock                             | Judgment   | Reviewer list                               |
| Dock labels stay readable over photos and dark buttons                | Judgment   | Reviewer list: manual contrast              |
| Use a solid panel for reduced transparency or missing support         | Judgment   | Reviewer list                               |
| Reserve room so the last action clears the dock                       | Judgment   | Reviewer list                               |
| Sticky top reveals glass on scroll; reduced motion switches instantly | Rendered   | `checkReducedMotion`. Judgment: reveal      |
| Sidebar, sticky bottom and layout picker follow their modes           | Judgment   | Reviewer list                               |

## Controls and feedback

| Rule                                                                       | Group      | Check                                                                 |
| -------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------- |
| Main action is a filled button; reset is soft; navigation is a link        | Judgment   | Reviewer list                                                         |
| Pick segments, switch, select or popover by task                           | Judgment   | Reviewer list                                                         |
| Actions are 48px tall                                                      | Rendered   | `checkTarget`; axe `target-size`                                      |
| A field beside an action in a row is as tall as the action                 | Rendered   | Family (see below); `Field.spec.ts`                                   |
| Leave space between neighbors so rings stay distinct                       | Rendered   | axe `target-size`. Judgment: ring overlap                             |
| Button padding is 20px on desktop, 16px on phones                          | Write time | architecture `theme-value`. Judgment: amount                          |
| Hover softens the fill without moving the control                          | Judgment   | Reviewer list                                                         |
| Keyboard focus is a visible outline, not hover                             | Rendered   | States: focus visible; `checkFocus`                                   |
| Never remove the outline                                                   | Write time | stylelint `outline: none` and `outline: 0`                            |
| Hover must not hide the focus ring                                         | Rendered   | States: hover with focus at 390 and 1440                              |
| Look-alike controls share chevron, radius, height, padding and centering   | Rendered   | Family: compared with Select, Input, Checkbox and Tooltip (see below) |
| Chevrons and triangles come only from the shared `--baui-chevron` mask     | Write time | stylelint and ESLint `baui/no-drawn-chevron`, one exception (below)   |
| A field's hover outline equals its focus outline                           | Rendered   | State: hover and focus at 390 and 1440                                |
| An invalid field shows one error outline, as wide as the focus outline     | Rendered   | State: invalid at rest, hovered and focused                           |
| A hover fill keeps even room around its content, never touching it         | Rendered   | Hover: insets of the fill and its cell at 390 and 1440                |
| Nothing is open or highlighted at rest unless a prop opens it              | Rendered   | Rest: story before any interaction                                    |
| Inset the ring where an overflow container would clip it                   | Judgment   | Reviewer list                                                         |
| Keep the active destination or checked segment filled                      | Judgment   | Reviewer list                                                         |
| Expose state through native state or `aria-current`                        | Rendered   | axe ARIA rules in browser specs                                       |
| Transitions are 140 or 160ms, only without reduced motion                  | Rendered   | `checkReducedMotion`. Write time: token timing                        |
| Avoid scale, bounce and layout movement                                    | Judgment   | Reviewer list                                                         |
| Switch track and knob are concentric with equal gaps                       | Rendered   | Corners: track follows knob. Judgment: gap                            |
| Switch markup is a labeled checkbox with a switch role                     | Rendered   | axe in browser specs                                                  |
| Switch travel mirrors in right-to-left layouts                             | Judgment   | Reviewer list                                                         |
| Switch keeps a usable look in forced colors                                | Judgment   | Reviewer list                                                         |
| Each field has a visible label above it, not a placeholder alone           | Rendered   | axe label rules. Judgment: position and gap                           |
| Place short fields side by side; Notes spans both                          | Judgment   | Reviewer list                                                         |
| Fields and actions stack at the narrow container widths                    | Judgment   | Reviewer list                                                         |
| Select trigger fits the longest value without shifting the page            | Judgment   | Reviewer list                                                         |
| Picker has soft selected row, checkmark and visible focus                  | Judgment   | Reviewer list                                                         |
| Popovers anchor to their trigger; Escape, outside click, focus return work | Rendered   | Overlay: beside its trigger in both directions. Judgment: closing     |
| Errors sit next to the field, linked with `aria-describedby`               | Rendered   | axe ARIA reference rules. Judgment: placement                         |
| Keep typed values after a failure; explain empty results                   | Judgment   | Reviewer list                                                         |

On its own a field is 48px tall. In a row with an action it takes the action's height, not the other way around. So a button below a field in a form never grows.

- An `Input`, `Select`, `Combobox` or `Suggestions` does this in any row, right beside the action.
- A labeled `Field` does it in `Cluster`, `FilterBar`, `Grid`, `PanelHeader`, `Toolbar` and a `Stack` with `rowAt`. CSS cannot tell a row of your own from a stacked form, so put a `Field` and its `Button` in a `Cluster`.

<img src="design-checks/field-beside-action.webp" width="362" alt="An input, a select and a labeled field, each as tall as the button beside it. In a stack the field is taller than the button below it." />

A `Select` in a `Field` is compared with Input. Elsewhere it is compared with the Select reference.

**Family** covers Select, text fields, Textarea, choice rows and the labels that hovering brings up. Some members share fewer traits: pickers and summaries, such as Disclosure's, only the chevron, a combobox and a field with an icon or button all but the padding, and a switch row the radius and centering. Checkbox, radio, slider, color, file and image inputs outside a choice row are not compared. A field beside an action is compared at the height of a Button.

**State** tries the first visible Input, Textarea and Select of each kind, variant and state. It reads outlines on the field itself. One drawn on a wrapper counts as missing, and a second one there goes unseen.

**Hover** tries the first visible control of each kind, variant and state. It reads fills on the control and its two nearest parents. A calendar day may leave free space below its date. Neither State nor Hover reads pseudo-elements.

**Overlay** opens what each visible, enabled `popovertarget` button controls. Dialogs, and drawers as tall as the screen at one of its sides, cover the page on purpose, so it skips them.

**Rest** passes a story that sets `open`, `defaultOpen`, `highlighted` or `defaultHighlighted`.

**`baui/no-drawn-chevron`** finds turned borders and squares, border triangles, clip paths with three or six points, arrowhead characters, and svg paths of two mirrored strokes, open or filled with a right angle at the tip. A path that uses other commands, such as `h` or `v`, passes, so reviewers still look at new icons. The one exception is the plain Select in browsers without base-select, such as Firefox: `Icon.css` draws the same shape there with two gradients, because a mask would hide the label. The rule does not see gradients. Never draw another chevron this way.

## Data and images

| Rule                                                                               | Group    | Check                              |
| ---------------------------------------------------------------------------------- | -------- | ---------------------------------- |
| Chart strokes, dashes and fills follow the reference                               | Judgment | Reviewer list                      |
| Grid lines are faint and dashed with a solid baseline                              | Judgment | Reviewer list                      |
| Label few ticks; move the legend below 36rem                                       | Judgment | Reviewer list                      |
| One peak point gets a marker and label                                             | Judgment | Reviewer list                      |
| Chart has a text summary and an exact-data table                                   | Judgment | Reviewer list                      |
| Tooltips work from focus and touch                                                 | Judgment | Reviewer list                      |
| Tables use one quiet header strip and hairline rows                                | Judgment | Reviewer list                      |
| Table columns drop and rows reflow at the stated widths                            | Judgment | Reviewer list                      |
| Table headers stay available to assistive technology                               | Rendered | axe table rules in browser specs   |
| Avatars are 32px circles; status is a dot plus a word                              | Judgment | Reviewer list                      |
| Product rows show image, name, units and price                                     | Judgment | Reviewer list                      |
| Metric art is one simple object at the lower right                                 | Judgment | Reviewer list                      |
| Images use `contain` or `cover`, reserve space, use empty alt when text names them | Rendered | axe `image-alt`. Judgment: fit     |
| Icons are open line, `currentColor`, 20px with 1.75 stroke                         | Rendered | Icon stroke check. Judgment: style |
| Icon-only controls have names; decorative SVGs are hidden                          | Rendered | axe name rules in browser specs    |

## New components

| Rule                                                          | Group      | Check                                                   |
| ------------------------------------------------------------- | ---------- | ------------------------------------------------------- |
| Start from an existing pattern and reuse its styles           | Judgment   | Reviewer list                                           |
| Define each role once as a shared, existing token             | Write time | architecture `unknown-token`, `theme-value`             |
| Keep styles scoped to the library                             | Write time | architecture `global-style`                             |
| Keep specificity low and avoid `!important`                   | Write time | stylelint specificity limit; `declaration-no-important` |
| Keep accent and font tokens configurable with dark pairs      | Judgment   | Reviewer list                                           |
| Use semantic HTML: landmarks, headings, lists, tables, labels | Rendered   | axe in browser specs. Judgment: choice                  |
| Prefer native CSS and HTML over JavaScript                    | Judgment   | Reviewer list                                           |
| Make enhancements optional; every task works without them     | Rendered   | Corners without `corner-shape`. Judgment: rest          |
| Keep visible text out of CSS                                  | Write time | architecture `ui-text`                                  |

## Screen review

| Rule                                                                   | Group    | Check                                                            |
| ---------------------------------------------------------------------- | -------- | ---------------------------------------------------------------- |
| First glance shows purpose, leading value and next action              | Judgment | Reviewer list                                                    |
| Body fits at 320, 375 and 390; last action clears the dock             | Rendered | Page overflow. Judgment: dock clearance                          |
| Columns change before content collides at 768, 1024 and 1440           | Rendered | Page overflow at 1440. Judgment: collisions                      |
| Spacing matches the table, also with one filtered row                  | Rendered | Spacing: gap scale. Judgment: visible edges                      |
| Corners match, stay stable on open, dock tabs and switch ends          | Rendered | Corners checks                                                   |
| Depth is quiet; popovers stay anchored                                 | Rendered | Overlay: beside its trigger. Judgment: depth                     |
| Long names, large amounts, zero and no results hold up                 | Judgment | Reviewer list                                                    |
| Contrast holds in both themes and under glass                          | Rendered | axe `color-contrast`. Judgment: glass                            |
| Tab order, focus, keys and a tap alternative work                      | Rendered | `checkFocus`; States. Judgment: order, keys                      |
| Accessibility: names, 200% text, reflow, forced colors, reduced motion | Rendered | axe; 200% capture; `checkReducedMotion`. Judgment: screen reader |

## Adding a check

When a judgment rule becomes measurable, add the check, a passing fixture and a failing fixture. Then move its row to Write time or Rendered and name the check. Never add skips or known-violation lists to get a pass.
