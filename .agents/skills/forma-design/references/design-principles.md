# Choose by task

Start from the closest job in the [dashboard](../../../../ref/dashboard.html). Reuse its reading order and visual weight. A similar name alone is weak evidence.

| Job                 | Inspect                              | Decision to make                                                                                                                   |
| ------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Explain a result    | Report summary, notifications, Alert | Keep the message near its cause. Pair words with a shape for status. Keep the correction easier to read than the decoration.       |
| Help someone start  | Products and report headers          | In an empty state, say what is missing and give one useful next step. Avoid a second card inside the panel.                        |
| Complete a task     | Report form, profile, settings       | Use a field for input, a popover for optional context and a dialog only for a blocking decision. Keep focus and dismissal visible. |
| Compare many values | Orders and chart                     | Align repeated values, keep labels close and reserve strong color for meaningful differences. Check the densest realistic case.    |
| Move between views  | Header and phone dock                | Distinguish current, hover and focus. Keep a tap alternative when content scrolls sideways.                                        |

Before adding a visual detail, answer these questions:

- What gets harder to understand if this line, fill, icon or shadow goes away? Remove decoration that has no job. Keep control boundaries and focus indicators.
- Do visible edges line up after font leading, inner padding and tap areas? Count each gap once. Derive corners from the inset using the [corner rules](../../../../ref/design-rules.md#4-corners).
- What happens in a narrow panel on a wide page? Reflow by available space before reducing type, padding or touch targets.
