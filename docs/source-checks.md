# Source checks

Run `pnpm run structure` for [component paths](../CONTRIBUTING.md#test-paths) and `pnpm run architecture` for exports and imports.

- Use `export default Name` in `Name.tsx` and `export { default } from "./Name"` in its index. Keep helpers in lower camel case in `.ts`.
- Keep at most 20 direct entries per directory in `src`, `tests`, `e2e`, `tools` and `docs`. Files and folders count together.
- In `src`, use `./Name` for siblings and `@/components/forms/Choice` for other components. Omit script extensions, `/index` and trailing slashes. Use `@tests/` and `@e2e/` for test helpers. Only stories may import `@stories/` helpers or Storybook.
- Keep `src/tokens` independent. `src/shared` may use tokens. Keep both free of React, JSX and browser globals.
- Put a generic React hook, one with no component knowledge, in `src/hooks/useName.ts`. It may use React, `src/shared`, tokens and other hooks, never components, JSX or browser globals. Components import it as `@/hooks/useName`. Hooks stay internal: the package doesn't export them. A hook that knows its component stays in the component's file.
- Use native controls and CSS queries. The check flags common fake controls, resize listeners, viewport reads and width or height queries in JS. For behavior CSS cannot provide, explain the gap and test the fallback.
- Use `.baui-` classes, `baui-` keyframes and `--baui-` variables. Define theme values in token CSS. `var()` names must exist there or in the same stylesheet, even in fallbacks. A variable that a component sets must have a reader in the library. Keep `:root` in token CSS.
- Pass copy, accessible names, locale and direction from the caller. Empty alt text, punctuation and `dir="auto"` are valid.

Review computed imports, indirect strings, runtime styles and the actual CSS cascade by hand. The checks read literal imports, JSX and CSS. They catch common colors, spacing, type, corner, shadow and timing values. They allow layout dimensions, hairlines and zero resets. A declared token can still be out of scope at runtime.
