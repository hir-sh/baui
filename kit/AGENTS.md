# @hir-sh/baui for coding agents

React 19 components for dashboards, record lists, inboxes, schedules, reports, booking forms, settings and landing pages in the Forma style. Read this before writing UI with the package.

1. Read [the BAUI skill](skills/baui/SKILL.md) in this package. It covers setup, page composition, which component fits which job and a review list. Open its references only when you need them.
2. To make later sessions find it, run `npx --no-install baui-catalog init` in the project. It copies the skill to `.claude/skills/baui` and `.agents/skills/baui` and adds a short block to `AGENTS.md`, and to `CLAUDE.md` if one exists.
3. Look things up instead of reading declarations or `catalog.json`:
    - `npx --no-install baui-catalog index`: every component by category, with one line that says when to use it.
    - `npx --no-install baui-catalog show Panel`: when to use one component, what to use instead, what to avoid, its props and an example.
    - `npx --no-install baui-catalog recipe overview`: a complete page to start from. Also `records`, `detail`, `inbox`, `schedule`, `report`, `settings`, `landing` and `booking`. The app pages import `frame`. Some keep a part in a file of its own: `inbox` in `conversation`, `schedule` in `appointment`, `report` in `figures`, `landing` in `pricing` and `booking` in `questions`.
    - `npx --no-install baui-catalog --mcp`: the same as an MCP server.
4. Before you say a page is done, run `npx --no-install baui-catalog check` and fix what it lists.
5. Import `@hir-sh/baui/styles.css` once, load the font as the skill's setup shows, and put `Theme` around the app and `Shell` around every page. Compose components and add no colors or layout CSS of your own.
