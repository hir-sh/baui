# Agent workflow

| When               | Check                                                                                                                                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start a session    | Run `npm run sensors:start` as a background job in this checkout. It watches edits, combines bursts and runs fast checks. Stop the job with SIGINT.                                                                        |
| After a batch      | `npm run check:affected` uses local changes since the common ancestor with `origin/main`. Without a remote it uses HEAD or the initial tree. Pass explicit paths for a smaller batch.                                      |
| Diagnose logic     | `npm run test:affected -- tests/version.test.ts` runs related unit tests. Changes outside the import graph fall back to all units.                                                                                         |
| Exercise a state   | `npm run test:component -- environment narrow` builds and runs matching unit and browser tests. Use a path relative to `e2e` without `.spec.ts` for duplicate names. Omit the profile to run all seven.                    |
| Improve assertions | `npm run mutation:incremental` reuses previous results. Use full verification after helper, dependency or config changes.                                                                                                  |
| Check progress     | `npm run sensors:status` returns 0 for full success, 1 for a current failure and 2 for partial or stale evidence. Find logs and JSON under `reports/sensors/`.                                                             |
| Handoff            | Run `npm run verify` in the background on the final tree. Review the diff while it runs. Wait for success. Run `npm run health` after verification for timing trends, dependency updates and possible duplicate functions. |

- Run one component, mutation or verification job at a time per checkout. Use separate worktrees for independent writers. If a checked input changes, rerun the affected job. A focused result can miss runtime imports, shared CSS and consumers outside the import graph.
- For a scoped task, list allowed paths or globs in `reports/sensors/scope.txt`, one per line. Status flags other changes for review. Include pre-existing work and remove the list at handoff. Three identical failure summaries trigger a stop reminder. Apply the repair limit even if logs differ.
- Use a known failing case first. Use `npm run test:browser -- --last-failed` only for diagnosis. For shared tokens, styles or fixtures, widen the scope. Keep the full result tied to the final tree.
- Review [source boundaries](source-checks.md) before adding a module. For repair budgets and handoff, follow [delivery](../.agents/skills/agentic-ui-delivery/SKILL.md).
