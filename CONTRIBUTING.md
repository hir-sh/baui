# Contributing

## Test paths

- Group components by purpose, like [Checkbox](src/components/forms/Checkbox). Each `src/components/group/Name/` contains `Name.tsx`, `index.ts`, `Name.css`, `Name.test.tsx` and `Name.spec.ts`. Export the public API through `src/index.ts`.
- Add `Name.stories.tsx` beside each public component. Export `Playground` using the [Button example](src/components/actions/Button/Button.stories.tsx). [Check the controls](README.md#storybook) after prop changes.
- Import `test` and `expect` from [the browser fixture](e2e/fixture.ts). It runs axe and checks page overflow after each test. Test open and error states before closing them.
- Cover keyboard and touch behavior, focus return, long translations and both directions. Set the actual theme in the example under test. Browser color preference alone does not switch a light-default theme.
- Use the [Forma review list](ref/design-rules.md#11-review-a-screen) for visual, screen reader and fallback checks. For native options, see [Modern CSS](https://github.com/mikezupper/modern-css-skill) and [Modern CSS and HTML](https://github.com/kemiljk/modern-css-html).

## Gates

| Gate                                  | Blocks on                                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Static checks                         | Type errors, lint warnings, formatting drift, cycles, unused code or dependencies                                   |
| Size and complexity                   | Over 250 lines per source file, 60 nonblank lines per function, complexity above 8 or cognitive complexity above 10 |
| Duplication                           | Any matching block of at least 6 lines and 50 tokens                                                                |
| Coverage                              | Below 100% per file for lines, branches, functions or statements in library code and the source policy              |
| Mutation                              | Score below 90% overall or in any file with valid mutations, incomplete results or no valid mutations in the run    |
| Browser                               | Failed interactions, axe violations or page overflow in the [browser profiles](playwright.config.ts)                |
| [Architecture](docs/source-checks.md) | Invalid imports, global styles, missing tokens, hard-coded UI text or non-native controls                           |
| [Package](docs/package-checks.md)     | Broken installs, invalid types, export drift, unmarked breaking changes, side effects or size limits                |

Use [focused checks](docs/sensors.md) during edits. The commit hook checks the working tree. Push from a clean checkout of the exact commit. The push hook reuses a full pass only when its inputs still match. CI runs full verification in a clean checkout and keeps reports for seven days.

## Trunk and releases

- Branch from `main` with `feat/`, `fix/`, `chore/` or `hotfix/`. Aim to merge within two days. Rebase on `main` and open a small PR back to it.
- Use [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) for commits and PR titles. Follow the [team rules](commitlint.config.js): `fix(menu): Restore focus`, 72 characters max. Use an imperative verb. Add `Jira: ABC-123` when applicable.
- For breaking changes, mark both subject and PR title, e.g. `feat(menu)!: Replace the selection API`. Add migration steps in the PR. A `BREAKING CHANGE:` footer is optional.
- Use rebase merge. The [workflow](.github/workflows/quality.yml) publishes the verified tarball as `@<owner>/baui` to GitHub Packages on each push to `main`. It then tags the commit `v<version>` and writes a GitHub release. PRs only build and pack.
- Update dependencies by hand in a `chore/` PR. Keep `@types/node` on the Node major in `.nvmrc`, and raise both together.
- Keep the initial version in `package.json` fixed. The first commit seeds `0.1.0`. Each later commit bumps major for a breaking change, minor for `feat`, patch otherwise. Only the final version of each push is published. Its release notes list the commits since the previous release under breaking changes, features and fixes (`fix`, `perf`, `revert`), with the rest folded into internal changes. Write subjects for the package's users.

### Connect GitHub once

Follow [GitHub setup](docs/github.md). Check that `main` requires `conventions`, `gate-integrity`, `verify` and independent approval. Confirm the publish job reads back the exact package it published and the release job tags it.
