# Agentic UI

React 19 and TypeScript components for admin dashboards. Run `npm run catalog` to find a component or `npm run catalog -- Button onClick` to check a prop.

Import `@<owner>/agentic-ui/styles.css` once. Use `@local/agentic-ui/styles.css` for the local archive. Wrap the dashboard in `Theme`. Set `mode="dark"` for dark mode. Override `--aui-primary`, `--aui-secondary`, `--aui-body-font` and `--aui-display-font` on the theme. Unlayered app styles take priority over the `agentic-ui` layer.

## Setup

1. Use Node from `.nvmrc` and npm 11. Run `npm ci`. Done when `git config --get core.hooksPath` prints `.husky/_` in a local clone.
2. Run `npm run browsers:install`. On a fresh Linux runner, add `-- --with-deps`. Done when `npm run test:browser` passes in all seven profiles.
3. Run `npm run verify`. Done when it exits with status 0. This is the same command as [CI](.github/workflows/quality.yml).

For daily work, use [focused checks and background feedback](docs/sensors.md). Run long checks on a stable tree. [Delivery](.agents/skills/agentic-ui-delivery/SKILL.md) describes review and handoff. Follow [GitHub setup](docs/github.md) to activate review and publishing.

## Storybook

Run `npm run storybook` and open [Storybook](http://127.0.0.1:6006). Pick a component and edit **Controls**. Use the toolbar to change theme, direction and viewport. Events, refs and fixed JSX slots show their types.

Keep [stories beside their components](CONTRIBUTING.md#test-paths). Pass props through to the component. [Refresh the catalog](docs/package-checks.md) after API changes. `npm run storybook:check` checks the built previews and prop rows. It runs in `npm run verify`.

## Reading a failure

| Signal                                           | Where to look                                                                                 |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Types, lint, formatting, dead code or test paths | Run `npm run check`. Each tool prints the file and rule. Use `npm run format` for formatting. |
| Copied blocks                                    | `reports/duplicates/jscpd-report.json`                                                        |
| Missing tests                                    | `coverage/index.html` shows the lines and branches.                                           |
| Package                                          | [Package checks](docs/package-checks.md) explain the archive, public API and size reports.    |
| Browser or axe                                   | [Browser checks](docs/browser-checks.md) explain the matrix, snapshots and traces.            |
| Weak assertions                                  | `reports/mutation/mutation.html` shows each change that survived.                             |

Read the [source rules](docs/source-checks.md) before adding components. Follow the [test paths](CONTRIBUTING.md#test-paths).
