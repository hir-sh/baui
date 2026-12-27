# Contributing

AI agents build, review and release BAUI, and the gates below apply to every change. Start with the [working agreement](AGENTS.md), then use this guide for setup, daily checks and releases. The [docs](docs/README.md) explain each check in depth.

## Setup

1. Use Node from `.nvmrc` and pnpm 12, e.g. `npm install --global pnpm@12`. Run `pnpm install`. Done when `git config --get core.hooksPath` prints `.husky/_` in a local clone.
2. Run `pnpm run browsers:install`. On a fresh Linux runner, add `--with-deps`. Done when `pnpm run test:browser` passes in all seven profiles.
3. Run `pnpm run verify`. Done when it exits with status 0. [CI](.github/workflows/quality.yml) runs the same checks as parallel jobs.

## Daily work

- Use [focused checks and background feedback](docs/sensors.md) while you edit. Run long checks on a stable tree.
- Read the [source rules](docs/source-checks.md) before adding a component, and follow the [test paths](#test-paths).
- [Delivery](.agents/skills/baui-delivery/SKILL.md) describes review and handoff. UI work also follows [forma-design](.agents/skills/forma-design/SKILL.md) and [baui-native](.agents/skills/baui-native/SKILL.md).
- From an agent, run `pnpm run --silent catalog` to look up exports, or `node tools/catalog/cli.js --mcp` for the MCP tool.

## Parallel work

Several agents can work at once, each in its own worktree. These rules keep them from blocking each other.

- Start each task in its own worktree from `origin/main`, e.g. `git worktree add -b feat/menu ../baui-menu origin/main`, then run `pnpm install` there before any long check. Never link `node_modules` from another worktree: pnpm commands reinstall through the link and change that worktree's install while its checks run.
- Run heavy commands through `tools/sensors/heavy.sh`: `pnpm run verify`, full browser, visual and mutation runs, and Storybook builds. All worktrees share its slots, two by default (`BAUI_HEAVY_SLOTS`), first come first served.
- Keep each pull request to one area. A bundle waits for its slowest review, and each fix reruns all of its CI jobs.
- Leave a pull request that is only behind `main` to the [Train](.github/workflows/train.yml) workflow, which rebases one at a time on GitHub. Rebase locally only to resolve conflicts.
- For conflicts in generated files, take `main`'s side, then regenerate and review:
    - `src/tokens/index.ts`: `pnpm run tokens`.
    - `api/public.json`, `api/catalog.json` and the `components` list in `README.md`: `node tools/build.ts && node tools/pack.ts --update-api`.
    - Only the `components` list in `README.md`: `pnpm run docs:overview`.
- Leave the [size limits](docs/package-checks.md) alone in feature pull requests. They catch bloat, not growth, and the owner decides on raising them.
- When `main` fails, or a test fails only sometimes, fix it first in its own `hotfix/` pull request. A fix inside a feature pull request waits for that pull request's review.
- Keep each pull request watched until it merges and its release publishes, so a failed check, a conflict or a review wakes its author.

## Test paths

- Group components by purpose, like [Checkbox](src/components/forms/Checkbox). Each `src/components/group/Name/` contains `Name.tsx`, `index.ts`, `Name.css`, `Name.test.tsx` and `Name.spec.ts`. Export the public API through `src/index.ts`. Only a component that needs a package besides React gets an entry of its own, such as `src/editor.ts` for Tiptap, so nobody else has to install that package.
- Add `Name.stories.tsx` beside each public component. Export `Playground` using the [Button example](src/components/actions/Button/Button.stories.tsx), and `Translated` with Arabic copy from right to left. `pnpm run docs:showcase` names the components that lack one. The story Layout / Shell / All Components shows them all on one page. [Check the controls](#storybook) after prop changes.
- Use a component in the [Forma showcase](stories/shop) only where a shop's back office needs it, with English and Arabic copy. When a component keeps the showcase from looking or working its best, improve the component.
- Import `test` and `expect` from [the browser fixture](e2e/fixture.ts). It runs axe and checks page overflow after each test. Test open and error states before closing them.
- Cover keyboard and touch behavior, focus return, long translations and both directions. Set the actual theme in the example under test. Browser color preference alone does not switch a light-default theme.
- Use the [review list of the design guide](docs/design.md#review-a-screen) for visual, screen reader and fallback checks. For native options, see [Modern CSS](https://github.com/mikezupper/modern-css-skill) and [Modern CSS and HTML](https://github.com/kemiljk/modern-css-html).

## Storybook

Run `pnpm run storybook` and open [Forma](http://127.0.0.1:6006/?path=/story/layout-shell--forma). Pick a component and edit **Controls**. Use the toolbar to change theme, direction and viewport. Events, refs and fixed JSX slots show their types.

Keep stories beside their components and pass props through to the component. [Refresh the catalog](docs/package-checks.md) after API changes. `pnpm run storybook:check` checks the built previews and prop rows. It runs in `pnpm run verify`.

## Gates

| Gate                                  | Blocks on                                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Static checks                         | Type errors, lint warnings, formatting drift, cycles, unused code or dependencies                                   |
| Showcase                              | A public component without an example of its own in English and Arabic                                              |
| Size and complexity                   | Over 250 lines per source file, 60 nonblank lines per function, complexity above 8 or cognitive complexity above 10 |
| Duplication                           | Any matching block of at least 6 lines and 50 tokens                                                                |
| Coverage                              | Below 100% per file for lines, branches, functions or statements in library code and the source policy              |
| Mutation                              | Score below 90% overall or in any file with valid mutations, incomplete results or no valid mutations in the run    |
| Browser                               | Failed interactions, axe violations or page overflow in the [browser profiles](playwright.config.ts)                |
| [Architecture](docs/source-checks.md) | Invalid imports, global styles, missing tokens, hard-coded UI text or non-native controls                           |
| [Package](docs/package-checks.md)     | Broken installs, invalid types, export drift, unmarked breaking changes, side effects or size limits                |

Use [focused checks](docs/sensors.md) during edits. The commit hook checks the working tree. Push from a clean checkout of the exact commit. The push hook runs `pnpm run check` and the browser specs of changed components in every profile, or skips both after a full local pass on the same inputs. CI runs the full verification in a clean checkout as parallel jobs: static checks with the package, the browser matrix and the mutation shards. The required `verify` job passes only when all of them pass. Each job keeps its reports for seven days.

### Reading a failure

| Signal                                           | Where to look                                                                                   |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Types, lint, formatting, dead code or test paths | Run `pnpm run check`. Each tool prints the file and rule. Use `pnpm run format` for formatting. |
| Stale component list in `README.md`              | Run `pnpm run docs:overview` and commit `README.md`.                                            |
| Component without its own example                | Export `Playground` and `Translated` from its stories, then run `pnpm run docs:showcase`.       |
| Copied blocks                                    | `reports/duplicates/jscpd-report.json`                                                          |
| Missing tests                                    | `coverage/index.html` shows the lines and branches.                                             |
| Package                                          | [Package checks](docs/package-checks.md) explain the archive, public API and size reports.      |
| Browser or axe                                   | [Browser checks](docs/browser-checks.md) explain the matrix, snapshots and traces.              |
| Weak assertions                                  | `reports/mutation/mutation.html` shows each change that survived.                               |

## README and screenshots

The README's component overview and images come from the code. Refresh them instead of editing them by hand.

- `pnpm run docs:overview` rewrites the list between the `components` markers in `README.md` from `src/index.ts`, `src/editor.ts` and the [catalog](api/catalog.json). `node tools/pack.ts --update-api` runs it too, right after it refreshes the catalog, so adding, moving or describing a component updates the list in the same step. `pnpm run check` fails while the list is stale.
- `pnpm run docs:screenshots` builds Storybook and captures the README images into [docs/images](docs/images) in light and dark with Chromium. The shot list sits at the top of [the script](tools/docs/screenshots.ts). Run it after a visible change to the Forma dashboard or a pictured component. Review every image before you commit it, and keep the folder well under 1 MB.

## Trunk and releases

- Branch from `main` with `feat/`, `fix/`, `chore/` or `hotfix/`. Aim to merge within two days. Rebase on `main` and open a small PR back to it.
- Use [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) for commits and PR titles. Follow the [team rules](commitlint.config.js): `fix(menu): Restore focus`, 72 characters max. Use an imperative verb.
- For breaking changes, mark both subject and PR title, e.g. `feat(menu)!: Replace the selection API`. Add migration steps in the PR. A `BREAKING CHANGE:` footer is optional.
- Use rebase merge. The [workflow](.github/workflows/quality.yml) publishes the verified tarball as `@hir-sh/baui` to GitHub Packages on each push to `main`. It then tags the commit `v<version>` and writes a GitHub release. PRs only build and pack.
- Update dependencies by hand in a `chore/` PR. Keep `@types/node` on the Node major in `.nvmrc`, and raise both together.
- Keep the initial version in `package.json` fixed: the first release is `0.1.0`. Each later release bumps the version of the previous release tag once, by its largest change: major for a breaking change, minor for `feat`, patch otherwise. A release of three features after `2.10.2` is `2.11.0`. Runs on `main` go one at a time, so each sees the previous tag. If a publish passed but its tag is missing, rerun that run's release job, or the next push computes the same version and fails to publish. Each release's notes list the commits since the previous release under breaking changes, features and fixes (`fix`, `perf`, `revert`), with the rest folded into internal changes. Write subjects for the package's users.

### Connect GitHub once

Follow [GitHub setup](docs/github.md). Check that `main` requires `conventions`, `gate-integrity` and `verify` from GitHub Actions, `gate-review` from the gate reviewer app, a current branch and resolved threads. Confirm the publish job reads back the exact package it published and the release job tags it.
