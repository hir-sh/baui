# @hir-sh/baui for coding agents

React 19 components that build admin dashboards, record tables and forms in the Forma style. Read this before writing UI with the package.

1. Read [the BAUI skill](skills/baui/SKILL.md) in this package. It covers setup, page composition, which component fits which job and a review list. Open its references only when you need them.
2. To make later sessions find it, run `npx --no-install baui-catalog init` in the project. It copies the skill to `.claude/skills/baui` and `.agents/skills/baui` and adds a short block to `AGENTS.md`, and to `CLAUDE.md` if one exists.
3. Look things up instead of reading declarations or `catalog.json`:
    - `npx --no-install baui-catalog index`: every component by category, with one line that says when to use it.
    - `npx --no-install baui-catalog show Panel`: when to use one component, what to use instead, its props and an example.
    - `npx --no-install baui-catalog recipe overview`: a complete page to start from. Also `records`, `settings` and `landing`. `pricing` holds the sections that `landing` imports.
    - `npx --no-install baui-catalog --mcp`: the same as an MCP server.
4. Import `@hir-sh/baui/styles.css` once, load the font from the skill's setup, and wrap the app in `Theme` and every page in `Shell`. Compose components and add no colors or layout CSS of your own.
