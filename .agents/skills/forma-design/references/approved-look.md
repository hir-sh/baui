# The approved look

The owner approved this look on 2026-12-23 for every component. Where it differs from `ref/`, this file wins. Everything it doesn't mention still follows the [design rules](../../../../ref/design-rules.md). Values sit in [`src/tokens`](../../../../src/tokens).

## Space and size

- **Page:** one flat canvas color without gradients. White tiles lie on it without a border or shadow. When in doubt, use more space and fewer things.
- **Space:** 24px between tiles and 32px inside them. On phones 14px and 24px.
- **Controls:** 48px high on every screen.
- **Rows** in a sidebar, list or inbox: 60px high, or 84px with a 60px picture, 20px corners and no lines between them. Table rows are 72px without lines. The `dense` variant keeps lines.
- **Text:** 16px for content, 15px in controls, 14px for second lines, 13px in charts. Page titles are 34px, or 30px on phones. Small text has no letter spacing.

## Color

- **No accent color in the interface itself.** The primary color and lavender belong to data, pictures and tiles. Spinner, progress, rating, checks, unread marks, own chat messages and current states use ink or a neutral fill, unless the caller sets a tone. The focus color stays.
- **Selected** is a white tile on the page and a soft one inside a white panel, with dark text at weight 600 and a dark icon. It stays stronger than hover. Views and tabs use a soft track with a white tile.
- **Counts** are small dark pills with a light number.
- **Tinted tiles** have a soft gradient at 150 degrees, from a light to the full tint, with ink text.

## Components

- **Fields:** a gray fill with a thin edge. Hover and focus show the same outline. While someone types, the field takes the color of its panel. Disabled fields are paler and have no edge.
- **Sidebar:** docked on the page and wide. When a page brings its own list, the list stands beside the sidebar and the sidebar shrinks to icons. `floating` keeps the white panel.
- **Navbar:** the centered bar keeps its reference look, for landing pages.
- **Overlays:** dialogs and drawers come up from the bottom on phones. Side drawers float 12px from the edge.
- **Charts:** flat colors without patterns, solid faint grid lines, a thin dashed goal and no permanent peak label. The time before is a gray dotted line.
- **Calendar:** its cells and events keep the reference look.
