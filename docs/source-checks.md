# Source checks

Run `node tools/architecture/check.ts` from the repository root. Each failure gives a file, line, rule and fix.

- Keep `src/tokens` independent. `src/shared` may use tokens. Keep both free of React, JSX and browser globals. Components can use both layers. Import another component through its folder or `index`, including from the package entry. Keep demos outside the library.
- Use native controls and CSS queries. The check flags common fake controls, resize listeners, viewport reads and width or height queries in JS. For behavior CSS cannot provide, explain the gap and test the fallback.
- Define theme values in token CSS. `var()` names must exist there or in the same stylesheet, even in fallbacks. Use a class, ID, data attribute or `@scope` for component styles. Keep `:root` in token CSS.
- Pass copy, accessible names, locale and direction from the caller. Empty alt text, punctuation and `dir="auto"` are valid.

Review computed imports, indirect strings, runtime styles and the actual CSS cascade by hand. The checks read literal imports, JSX and CSS. They catch common colors, spacing, type, corner, shadow and timing values. They allow layout dimensions, hairlines and zero resets. A declared token can still be out of scope at runtime.
