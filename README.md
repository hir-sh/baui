# Agentic UI

React 19 and TypeScript library workspace. The package entry is empty until component work starts.

## Setup

1. Use Node from `.nvmrc` and npm 11. Run `npm ci`. Done when `git config --get core.hooksPath` prints `.husky/_` in a local clone.
2. Run `npm run browsers:install`. On a fresh Linux runner, add `-- --with-deps`. Done when `npm run test:browser` passes in all seven profiles.
3. Run `npm run verify`. Done when it exits with status 0. This is the same command as [CI](.github/workflows/quality.yml).

For daily work, use [focused checks and background feedback](docs/sensors.md). Run long checks on a stable tree. [Delivery](.agents/skills/agentic-ui-delivery/SKILL.md) describes review and handoff. Follow [GitHub setup](docs/github.md) to activate review and publishing.

## Reading a failure

| Signal                                           | Where to look                                                                                 |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Types, lint, formatting, dead code or test paths | Run `npm run check`. Each tool prints the file and rule. Use `npm run format` for formatting. |
| Copied blocks                                    | `reports/duplicates/jscpd-report.json`                                                        |
| Missing tests                                    | `coverage/index.html` shows the lines and branches.                                           |
| Package                                          | [Package checks](docs/package-checks.md) explain the archive, public API and size reports.    |
| Browser or axe                                   | [Browser checks](docs/browser-checks.md) explain the matrix, snapshots and traces.            |
| Weak assertions                                  | `reports/mutation/mutation.html` shows each change that survived.                             |

The [contribution rules](CONTRIBUTING.md) explain the checks. The initial tests cover the repository policy and native form behavior in the test harness.
