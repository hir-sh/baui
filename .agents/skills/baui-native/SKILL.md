---
name: baui-native
description: Choose native HTML and CSS for BAUI. Use before adding or changing component behavior, layout, events or browser fallbacks.
---

# Choose the smallest working interaction

1. Name the user action and expected result. Check the [replacement guide](https://github.com/mikezupper/modern-css-skill) and [examples](https://github.com/kemiljk/modern-css-html) for an alternative to each new handler or effect.
2. Try native controls and form submission first. Use `details` for disclosure, `popover` for temporary content and `dialog` for modal tasks. Keep the label, state, focus and dismissal behavior native.
3. Start narrow. Try container queries before measuring, `:has()` before mirroring state, scroll snap before drag code and `field-sizing` before auto-resize scripts. Give swipe and drag actions a keyboard and tap alternative.
4. Check support in Chromium, Firefox and WebKit. Keep a working base. Guard optional styles with `@supports`. Test both paths. If a browser cannot perform the task, explain the exact gap beside the smallest JS fallback.
5. In the [browser spec](../../../docs/browser-checks.md), prove the outcome with keyboard and touch. Repeat native actions on `noScripts`. Check names, focus, form values, errors and recovery where relevant. Report any screen reader checks still needed.
