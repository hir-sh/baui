# Agents in consumer apps

This page covers coding agents that build screens with the published package in someone else's app. Agents that work on this repository follow [AGENTS.md](../AGENTS.md) instead.

The goal is a screen that looks like the Forma references in `ref/` on the first try, for the fewest tokens.

## What agents read on their own

No agent reads files inside `node_modules` unless a prompt or an instruction file points there. The [Agent Skills client guide](https://agentskills.io/client-implementation/adding-skills-support.md) even tells clients to skip `node_modules` when they scan for skills. A package therefore has to put its guidance where agents already look.

| Agent                                                                                   | Instructions it loads                                    | Skill folders it scans                    |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------- |
| [Claude Code](https://code.claude.com/docs/en/memory)                                   | `CLAUDE.md`; `AGENTS.md` only when no `CLAUDE.md` exists | `.claude/skills`                          |
| [Codex](https://learn.chatgpt.com/docs/agent-configuration/agents-md)                   | `AGENTS.md`, up to 32 KiB                                | `.agents/skills`, by name only            |
| [Grok Build](https://docs.grok.com/build/agents-window/skills), formerly Cursor         | `AGENTS.md` and its rules                                | `.agents`, `.cursor`, `.claude`, `.codex` |
| [GitHub Copilot](https://docs.github.com/en/copilot/concepts/agents/about-agent-skills) | `AGENTS.md` and `.github/copilot-instructions.md`        | `.github/skills`, `.claude`, `.agents`    |
| [Antigravity CLI](https://antigravity.google/docs/cli/gcli-migration)                   | `AGENTS.md`                                              | `.agents/skills`                          |

Other findings that shaped the design:

- In [Vercel's eval](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals) a short docs index in `AGENTS.md` passed every task. A skill alone passed 53 % and was not invoked in 56 % of the runs. An always-loaded pointer matters more than the format of the docs behind it.
- [Next.js](https://nextjs.org/docs/app/guides/ai-agents) ships its docs inside the package and writes a managed block into the project's `AGENTS.md`, with a `CLAUDE.md` that imports it. [TanStack Intent](https://tanstack.com/intent/latest/docs/overview) does the same with skills.
- The [Agent Skills specification](https://agentskills.io/specification.md) keeps `SKILL.md` under 500 lines and loads references one level deep on demand. The name must match the folder and carry meaning, because Codex lists only names.
- [shadcn](https://ui.shadcn.com/docs/mcp), [Mantine](https://mantine.dev/guides/llms/), [Chakra](https://chakra-ui.com/docs/get-started/ai/mcp-server) and [MUI](https://mui.com/material-ui/getting-started/mcp/) offer an MCP server and an [llms.txt](https://llmstxt.org) on their websites. No agent fetches `llms.txt` by itself.
- [Claude Code](https://code.claude.com/docs/en/mcp) shows MCP prompts as slash commands and resources as `@` mentions. [VS Code](https://code.visualstudio.com/api/extension-guides/ai/mcp) exposes tools only, so every piece of guidance must also be reachable as a tool result.

## Design

1. The package ships `AGENTS.md`, `llms.txt` and a skill folder `skills/baui/`. `SKILL.md` stays short. It holds setup, page composition, the component choice by job and the Forma rules. Design rules, a review checklist and typechecked page recipes load on demand.
2. One command, `npx --no-install baui-catalog init`, copies the skill into `.claude/skills/baui` and `.agents/skills/baui`. It writes a short managed block into the project's `AGENTS.md`, and into `CLAUDE.md` when that exists. Agents then find the skill without a prompt, and the block stays current on every run.
3. The catalog command prints compact Markdown instead of JSON. An index groups components by category, and `show <Name>` prints props, valid combinations and one example from a recipe. Generated text comes from `api/catalog.json` and the source tree, never from copied prop lists. What a component is for stands in its own comment: `@use` says when to use it, `@instead` names another component and when that one fits better, and `@tip` says how to use it well. A test fails when a component has no `@use`, or when an `@instead` names one that does not exist.
4. The MCP server offers the same content as tools for every client. Claude Code also gets resources, a prompt and server instructions.

### Where it lives

| Source                      | In the package             | Notes                                                                                                                        |
| --------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `kit/AGENTS.md`, `llms.txt` | package root               | Entry points for agents that open the package, and the README an agent finds first.                                          |
| `kit/skills/baui/`          | `skills/baui/`             | Recipes import `baui` through the repository's path alias. Packing rewrites imports and names to the published package name. |
| generated                   | `references/components.md` | `baui-catalog index` writes it while packing, and `init` writes it again in the project.                                     |
| `tools/catalog/*.js`        | `tools/catalog/`           | Plain JavaScript, because Node does not strip types inside `node_modules`. The `.d.ts` files only serve the tests.           |

The recipes are checked like source: they typecheck, pass lint, render in a unit test and import only exported components. Change a recipe when a component's API changes, then rerun the eval.

| Command                                         | Prints                                                                                                      |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npx --no-install baui-catalog init`            | Installs the skill and the managed block. `--skills-only` skips the block.                                  |
| `npx --no-install baui-catalog index`           | Every component by category, with one line on when to use it, about 2,300 tokens.                           |
| `npx --no-install baui-catalog show Panel`      | When to use it, what instead, props, valid combinations and an example.                                     |
| `npx --no-install baui-catalog recipe overview` | A complete page. Also `records`, `settings` and `landing`. `pricing` holds sections that `landing` imports. |
| `npx --no-install baui-catalog --mcp`           | The MCP server. Older JSON lookups such as `baui-catalog Button onClick` still work.                        |

The words `init`, `index`, `show` and `recipe` now start commands, so the older keyword search no longer runs for them. A test keeps exports from taking those names.

## Evaluation

The eval in `tools/agents/` installs a packed tarball into a fresh Vite, React and TypeScript app outside the repository. It then runs headless `claude -p` on each task in `tools/agents/tasks.json`, with a fixed model, prompt, tool list and budget. User settings and MCP servers stay out of the run. Built-in skills stay in.

For each run it records:

- turns, input tokens with and without cache, output tokens and cost from the transcript;
- the type check and the production build;
- axe violations, horizontal overflow and console errors at 1440 × 900 and 390 × 844, with full-page screenshots;
- how much of the markup uses package components, plus custom CSS lines, inline styles and color literals;
- with `--judge`, a score from a second model that compares the screenshots with the references against [the rubric](../tools/agents/rubric.md).

Run one condition at a time, since each run builds an app and starts a browser.

```sh
pnpm run release:pack
pnpm run agents:eval --label baseline --tarball reports/package/hir-sh-baui-1.1.15.tgz --judge
pnpm run agents:eval --compare baseline --compare kit
```

Results go to `reports/agents/<label>/<task>/`. Each run takes about five minutes and costs about $0.25 with the default model. One run per task and condition is noisy, so treat a single point of difference as noise.

### Vite build note

Vite 8 minifies CSS with Lightning CSS for `chrome111`, which lowers `light-dark()`. Until 67f2b9f that left every package color invalid in a production build, so the recorded baseline and kit runs set `build.cssTarget` in the eval app for every condition. The theme now redeclares its tokens for lowered builds, and `tools/package/lightning.ts` checks them at pack time. The eval app and the skill therefore keep Vite's defaults.

## Baseline

Package 1.1.15 as published, without any agent guidance. Model `claude-sonnet-5-5` for agent and judge.

| Task     | Turns | Input tokens | Uncached | Output | Cost  | Build | Axe nodes | Package share | Components | Custom CSS | Color literals | Rubric /30 |
| -------- | ----- | ------------ | -------- | ------ | ----- | ----- | --------- | ------------- | ---------- | ---------- | -------------- | ---------- |
| orders   | 16    | 275k         | 31k      | 9k     | $0.24 | pass  | 0         | 0.51          | 14         | 0          | 17             | 17         |
| settings | 9     | 140k         | 19k      | 9k     | $0.18 | pass  | 4         | 0.90          | 19         | 0          | 0              | 21         |

- Both agents first looked for a README inside the package, found none and read `catalog.json` with Node one-liners. The orders agent also loaded a general chart skill.
- Neither page sets the canvas color, so the panels sit on white instead of the gray Forma canvas.
- On a phone the orders table keeps every column. Status badges wrap one letter per line.
- The settings page has no `main` landmark, and its save action floats between two panels.

| Orders                                                  | Settings                                                    |
| ------------------------------------------------------- | ----------------------------------------------------------- |
| ![Orders, desktop](agents/baseline-orders-desktop.webp) | ![Settings, desktop](agents/baseline-settings-desktop.webp) |
| ![Orders, phone](agents/baseline-orders-phone.webp)     | ![Settings, phone](agents/baseline-settings-phone.webp)     |

## With the kit

The package with the kit, installed with `npx --no-install baui-catalog init` before the agent starts. Same tasks, model, budget and judge as the baseline. Two runs per task show how much one run varies.

| Task     | Run      | Turns | Input tokens | Uncached | Output | Cost  | Axe nodes | Custom CSS | Color literals | Rubric /30 |
| -------- | -------- | ----- | ------------ | -------- | ------ | ----- | --------- | ---------- | -------------- | ---------- |
| orders   | baseline | 16    | 275k         | 31k      | 9k     | $0.24 | 0         | 0          | 17             | 17         |
| orders   | kit 1    | 9     | 110k         | 18k      | 5k     | $0.13 | 2         | 7          | 0              | 24         |
| orders   | kit 2    | 9     | 86k          | 17k      | 5k     | $0.13 | 0         | 7          | 0              | 23         |
| settings | baseline | 9     | 140k         | 19k      | 9k     | $0.18 | 4         | 0          | 0              | 21         |
| settings | kit 1    | 9     | 81k          | 14k      | 3k     | $0.10 | 0         | 7          | 0              | 25         |
| settings | kit 2    | 10    | 102k         | 15k      | 5k     | $0.12 | 0         | 7          | 0              | 22         |

- Every kit run loaded the skill first, printed the closest recipe and adapted it. None read declarations or `catalog.json`.
- On average input tokens fell by 64 % on orders and 35 % on settings, and cost by 40 to 45 %. The rubric rose by 6.5 and 2.5 points.
- The 7 CSS lines are the canvas setup from the skill. No run added colors or inline styles.
- Kit 1 found an unlabeled header region in the overview recipe. Kit 2 ran after the recipe wrapped it in `header`.
- The judge still marks down the stretched narrow panel beside a tall one, the native file and select controls, and the fixed phone navigation, which covers content in a full-page capture.

| Orders                                             | Settings                                               |
| -------------------------------------------------- | ------------------------------------------------------ |
| ![Orders, desktop](agents/kit-orders-desktop.webp) | ![Settings, desktop](agents/kit-settings-desktop.webp) |
| ![Orders, phone](agents/kit-orders-phone.webp)     | ![Settings, phone](agents/kit-settings-phone.webp)     |
