# Choose by task

Start from the closest job in the [Forma showcase](../../../../stories/shop). Reuse its reading order and visual weight. A similar name alone is weak evidence.

| Job                 | Inspect                          | Decision to make                                                                                                                   |
| ------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Explain a result    | An order's payment, Toast, Alert | Keep the message near its cause. Pair words with a shape for status. Keep the correction easier to read than the decoration.       |
| Help someone start  | An inbox without open questions  | In an empty state, say what is missing and give one useful next step. Avoid a second card inside the panel.                        |
| Complete a task     | Settings, a product, a new event | Use a field for input, a popover for optional context and a dialog only for a blocking decision. Keep focus and dismissal visible. |
| Compare many values | Orders, products and Analytics   | Align repeated values, keep labels close and reserve strong color for meaningful differences. Check the densest realistic case.    |
| Move between views  | Sidebar, phone bar and tabs      | Distinguish current, hover and focus. Keep a tap alternative when content scrolls sideways.                                        |

Before adding a visual detail, answer these questions:

- What gets harder to understand if this line, fill, icon or shadow goes away? Remove decoration that has no job. Keep control boundaries and focus indicators.
- Do visible edges line up after font leading, inner padding and tap areas? Count each gap once. Derive corners from the inset using the [corner rules](../../../../docs/design.md#corners).
- What happens in a narrow panel on a wide page? Reflow by available space before reducing type, padding or touch targets.
