# Agents in consumer apps

This page covers coding agents that build screens with the published package in someone else's app. Agents that work on this repository follow [AGENTS.md](../AGENTS.md) instead.

The goal is a page that looks as if a good designer had made it with this library, on the first try and for few tokens. It has to work well for the people who use it, too.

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

1. The package ships `AGENTS.md`, `llms.txt` and a skill folder `skills/baui/`. `SKILL.md` stays short. It holds the setup, which recipe to start from, which component fits which job, and what makes a page look and work well. Design rules for each kind of page, a review list and the recipes load on demand.
2. One command, `npx --no-install baui-catalog init`, copies the skill into `.claude/skills/baui` and `.agents/skills/baui`. It writes a short managed block into the project's `AGENTS.md`, and into `CLAUDE.md` when that exists. Agents then find the skill without a prompt, and the block stays current on every run.
3. The catalog command prints compact Markdown instead of JSON. An index groups components by category, and `show <Name>` prints props, valid combinations and an example. Generated text comes from `api/catalog.json` and the source tree, never from copied prop lists. What a component is for stands in its own comment: `@use` says when to use it, `@instead` names another component and when that one fits better, `@tip` says how to use it well, and `@avoid` what goes wrong most often. A test fails when a component has no `@use`, when an `@instead` names one that does not exist, or when a component with an `@instead` has no `@avoid`.

    The example of a component is the export `NameExample` in `kit/examples`, printed with the data and the state it needs. Without one, the shortest use in a recipe is shown. A test fails when a component has neither, and `e2e/design/kit/examples.spec.ts` opens all of them in every browser profile.

4. The MCP server offers the same content as tools for every client. Claude Code also gets resources, a prompt and server instructions.

### Where it lives

| Source                      | In the package             | Notes                                                                                                                        |
| --------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `kit/AGENTS.md`, `llms.txt` | package root               | Entry points for agents that open the package, and the README an agent finds first.                                          |
| `kit/skills/baui/`          | `skills/baui/`             | Recipes import `baui` through the repository's path alias. Packing rewrites imports and names to the published package name. |
| generated                   | `references/components.md` | `baui-catalog index` writes it while packing, and `init` writes it again in the project.                                     |
| `tools/catalog/**/*.js`     | `tools/catalog/`           | Plain JavaScript, because Node does not strip types inside `node_modules`. The `.d.ts` files only serve the tests.           |

Agents follow the recipes closely, so a page is rarely better than the recipe it started from. That is why the recipes are checked like source: they typecheck, pass lint, import only exported components, and `e2e/design/kit/starters.spec.ts` opens each one in every browser profile and runs axe. It also does the main task of the pages where people work: pack an order, send an answer, search, move a visit, change the period, book. Storybook shows them under Layout/Shell. Change a recipe when a component's API changes, then rerun the eval.

| Command                                         | Prints                                                                                                                                                                                                                  |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx --no-install baui-catalog init`            | Installs the skill and the managed block. `--skills-only` skips the block.                                                                                                                                              |
| `npx --no-install baui-catalog index`           | Every component by category, with one line on when to use it, about 2,300 tokens.                                                                                                                                       |
| `npx --no-install baui-catalog show Panel`      | When to use it, what instead, what to avoid, props, valid combinations and an example. `show` and `recipe` take several names.                                                                                          |
| `npx --no-install baui-catalog recipe overview` | A complete page. Also `records`, `detail`, `inbox`, `schedule`, `report`, `settings`, `landing` and `booking`, and the parts they import: `frame`, `conversation`, `appointment`, `figures`, `pricing` and `questions`. |
| `npx --no-install baui-catalog check`           | What on the finished pages does not fit the guide, with file and line. It exits with 1 until nothing is left to fix. Takes files and folders.                                                                           |
| `npx --no-install baui-catalog --mcp`           | The MCP server. Older JSON lookups such as `baui-catalog Button onClick` still work.                                                                                                                                    |

The words `init`, `index`, `show`, `recipe` and `check` now start commands, so the older keyword search no longer runs for them. A test keeps exports from taking those names.

### What the check finds

Agents cannot see the page, and the type check cannot tell a good one from a bad one. `tools/catalog/check/` reads the code instead. It knows the mistakes that the evaluation below turned up, and those that follow from the skill: a `Button` without a variant or without anything to do, styling and controls of one's own, tables that scroll sideways or hold several entries in one cell, a row of a `Bento` that does not add up, two titles or two main steps in one view, and a project without the styles, the font or the `Theme`.

Rules that may have a reason behind them ask to look again and do not fail the command. The recipes and the examples pass every rule, and `tests/agents/samples.ts` holds for each rule what it finds and what comes close and is fine. To add a rule, put it into `controls.js`, `layout.js` or `bento.js`, and give it such a sample.

The package brings no parser, and an app may use any version of TypeScript or none. So `jsx.js` reads the elements itself, and a test compares it with TypeScript on every `.tsx` file of this repository.

## Evaluation

The eval in `tools/agents/` installs a packed tarball into a fresh Vite, React and TypeScript app outside the repository. It then runs headless `claude -p` on each task in `tools/agents/tasks.json`, with a fixed model, prompt, tool list and budget. User settings and MCP servers stay out of the run. Built-in skills stay in.

For each run it records:

- turns, input tokens with and without cache, output tokens and cost from the transcript;
- the type check and the production build;
- axe violations, horizontal overflow and console errors at 1440 × 900 and 390 × 844, with full-page screenshots;
- how much of the markup uses package components, plus custom CSS lines, inline styles and color literals;
- with `--judge`, a score from a second model that compares the screenshots with the pictures in `docs/images` against [the rubric](../tools/agents/rubric.md).

Each task is a run of its own with a folder of its own, so several can run at the same time.

```sh
pnpm run release:pack
pnpm run agents:eval --label kit --tarball reports/package/hir-sh-baui-2.42.0.tgz --setup "npx --no-install baui-catalog init" --judge
pnpm run agents:eval --compare before --compare kit
```

Results go to `reports/agents/<label>/<task>/`. Each run takes about five minutes and costs about $0.50 with the default model. One run per task and condition is noisy, so treat one or two points of difference as noise.

## Results

December 2026, model `claude-sonnet-5-6` for agent and judge. One agent built each page once. The judge then scored every page three times with the seven criteria of the rubric, without knowing which run it came from. The table shows the averages out of 35. "Before" is the package without usage notes, landing page parts and the new recipes.

| Task      | Asks for                                  | Before | With the kit | Cost before | Cost with the kit |
| --------- | ----------------------------------------- | ------ | ------------ | ----------- | ----------------- |
| `orders`  | The start page of a store's admin         | 20.7   | 27.3         | $0.30       | $0.47             |
| `landing` | A landing page with prices and a trial    | 21.7   | 28.3         | $0.53       | $0.51             |
| `inbox`   | An inbox with replies and customer facts  | 25.7   | 29.8         | $0.40       | $0.64             |
| `courses` | Courses, bookings and check-in, no recipe | 20.7   | 24.7         | $0.44       | $0.47             |

The three scores of a page lay at most three points apart. After these runs the kit changed once more: three comments in the recipes, and a `Metric` in a tall tile now has its number at the foot. A second run of `orders` with most of these changes scored 28, judged once.

`inbox` needed more rounds, so its score is the average of the last two pages:

| Round                                                     | Pages | Score      |
| --------------------------------------------------------- | ----- | ---------- |
| Usage notes and the first recipe                          | 1     | 26.3       |
| The first recipe with three comments, judged once         | 1     | 29         |
| A recipe with search, subjects, days and short answers    | 2     | 26.7, 27.7 |
| The same, with the reasons as comments inside that recipe | 2     | 30.0, 29.7 |

All pages built, without sideways scrolling, color values or inline styles of their own. Axe found something on one of them only: the inbox that was judged once had two regions with the same name, which one of the three comments is about.

What the pages taught, and what changed because of it:

- **Agents copy the closest recipe, down to its comments.** The dashboard stayed a row of four equal tiles until the overview recipe itself held four numbers in different places. A rule in the text alone did not change that. The inbox showed the same: its agents never opened the design notes, but they followed most comments in the recipe.
- **They build only what the task names.** Asked for one screen, they left out the navigation and the thing to do first. The skill now asks for both.
- **They cannot see the page.** What can go wrong in a layout has to be impossible or stand in the review list. So a centered `Stack` widens forms and centers badges by itself.
- **They look up many components at once.** `show` and `recipe` take several names, because shell loops need an approval that headless runs do not get.

The judge still marks down initials where a real product would have photos, and one-line footers.

| Task      | Before                                              | With the kit                                           |
| --------- | --------------------------------------------------- | ------------------------------------------------------ |
| `orders`  | ![Store admin, before](agents/before-orders.webp)   | ![Store admin, with the kit](agents/kit-orders.webp)   |
| `landing` | ![Landing page, before](agents/before-landing.webp) | ![Landing page, with the kit](agents/kit-landing.webp) |
| `inbox`   | ![Inbox, before](agents/before-inbox.webp)          | ![Inbox, with the kit](agents/kit-inbox.webp)          |
| `courses` | ![Courses, before](agents/before-courses.webp)      | ![Courses, with the kit](agents/kit-courses.webp)      |

### After the notes on what to avoid, the check and three more pages

The same setup, with three pages that no recipe covered before and one request of a single sentence. "Before" is version 4.4.0, "after" is the package with the notes on what to avoid, `baui-catalog check` and the recipes for a schedule, a report and a booking.

| Task       | Asks for                                       | Before | After | Cost before | Cost after |
| ---------- | ---------------------------------------------- | ------ | ----- | ----------- | ---------- |
| `schedule` | The week of a hair salon with four stylists    | 17.3   | 23.3  | $0.98       | $0.75      |
| `report`   | A quarter of a store beside the one before     | 26.3   | 25.3  | $0.91       | $0.59      |
| `booking`  | A repair booked step by step                   | 25.0   | 24.0  | $0.51       | $0.68      |
| `short`    | "A beautiful admin panel for my guitar school" | 27.0   | 26.7  | $0.84       | $0.70      |
| `courses`  | The same as above                              | 25.7   | 26.0  | $0.46       | $0.56      |

Only the schedule changed by more than noise. Without a recipe the agent had built a table with a column for each stylist, which broke into single letters on a phone. The other pages were already in the range of the recipes, and the new ones did not lift them further. All agents ran the check before they finished and started from the new recipes.

What these pages taught:

- **The calendar grew at night.** It added every hour up to the current time, so a page opened after midnight began with nine empty hours. The hours stay as they are now, and the picture was taken again after that fix.
- **Names of buttons left out their words.** "Mark Mia as paid" on a button that says "Mark paid" cannot be pressed by voice. Two agents wrote it that way, so the check has a rule for it.
- **What the judge still marks down:** the steps of a form take much room on a phone, a short panel beside a tall one has an empty foot, and there are few pictures.

| Task       | Before                                             | After                                          |
| ---------- | -------------------------------------------------- | ---------------------------------------------- |
| `schedule` | ![Salon week, before](agents/before-schedule.webp) | ![Salon week, after](agents/kit-schedule.webp) |
