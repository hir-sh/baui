# BAUI: Beautiful Accessible UI for AI Agents

React 19 and TypeScript components for admin dashboards. Start with the [Forma dashboard](stories/forma/Store.tsx).

## Find components from an agent

- Run `pnpm run --silent catalog` to list exports. In an installed app use `npx --no-install baui-catalog`.
- For a local MCP client, use command `npx` with args `["--no-install", "baui-catalog", "--mcp"]` in the consuming app. In this checkout use `node tools/catalog.js --mcp`. The read-only `baui_catalog` tool accepts `query` and `property`. It reads the same generated catalog as the CLI.
- Pass `Chart` for its contract, `Chart data` for nested fields and valid prop combinations, or `Chart '*'` for all native props. A miss returns `[]` and exit code 1. The [catalog](api/catalog.json) comes from the package declarations.
- Set `lang` and `dir` on `Theme`. Pass translated copy, including accessible names. Format dates and amounts with `Intl`. Import `tokens` from the package for CSS variable references in React styles.

Import `@<owner>/baui/styles.css` once. Use `@local/baui/styles.css` for the local archive. Wrap the dashboard in `Theme`. Set `mode="dark"` for dark mode. Override `--baui-primary`, `--baui-secondary`, `--baui-body-font` and `--baui-display-font` on the theme. Unlayered app styles take priority over the `baui` layer.

## Setup

1. Use Node from `.nvmrc` and pnpm 12, e.g. `npm install --global pnpm@12`. Run `pnpm install`. Done when `git config --get core.hooksPath` prints `.husky/_` in a local clone.
2. Run `pnpm run browsers:install`. On a fresh Linux runner, add `--with-deps`. Done when `pnpm run test:browser` passes in all seven profiles.
3. Run `pnpm run verify`. Done when it exits with status 0. This is the same command as [CI](.github/workflows/quality.yml).

For daily work, use [focused checks and background feedback](docs/sensors.md). Run long checks on a stable tree. [Delivery](.agents/skills/baui-delivery/SKILL.md) describes review and handoff. Follow [GitHub setup](docs/github.md) to activate review and publishing.

## Storybook

Run `pnpm run storybook` and open [Forma](http://127.0.0.1:6006/?path=/story/layout-shell--forma). Pick a component and edit **Controls**. Use the toolbar to change theme, direction and viewport. Events, refs and fixed JSX slots show their types.

Keep [stories beside their components](CONTRIBUTING.md#test-paths). Pass props through to the component. [Refresh the catalog](docs/package-checks.md) after API changes. `pnpm run storybook:check` checks the built previews and prop rows. It runs in `pnpm run verify`.

## Reading a failure

| Signal                                           | Where to look                                                                                   |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Types, lint, formatting, dead code or test paths | Run `pnpm run check`. Each tool prints the file and rule. Use `pnpm run format` for formatting. |
| Copied blocks                                    | `reports/duplicates/jscpd-report.json`                                                          |
| Missing tests                                    | `coverage/index.html` shows the lines and branches.                                             |
| Package                                          | [Package checks](docs/package-checks.md) explain the archive, public API and size reports.      |
| Browser or axe                                   | [Browser checks](docs/browser-checks.md) explain the matrix, snapshots and traces.              |
| Weak assertions                                  | `reports/mutation/mutation.html` shows each change that survived.                               |

Read the [source rules](docs/source-checks.md) before adding components. Follow the [test paths](CONTRIBUTING.md#test-paths).
