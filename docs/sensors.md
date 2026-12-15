# Agent workflow

| When               | Check                                                                                                                                                                                                                        |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start a session    | Run `pnpm run sensors:start` as a background job in this checkout. It watches edits, combines bursts and runs fast checks. Stop the job with SIGINT.                                                                         |
| After a batch      | `pnpm run check:affected` uses local changes since the common ancestor with `origin/main`. Without a remote it uses HEAD or the initial tree. Pass explicit paths for a smaller batch.                                       |
| Diagnose logic     | `pnpm run test:affected tests/version.test.ts` runs related unit tests. Changes outside the import graph fall back to all units.                                                                                             |
| Exercise a state   | `pnpm run test:component Checkbox narrow` builds and runs both colocated tests. For duplicate names, use the full path without `.spec.ts`. Omit the profile to run all seven.                                                |
| Improve assertions | `pnpm run mutation:incremental` reuses previous results. Use full verification after helper, dependency or config changes.                                                                                                   |
| Check progress     | `pnpm run sensors:status` returns 0 for full success, 1 for a current failure and 2 for partial or stale evidence. Find logs and JSON under `reports/sensors/`.                                                              |
| Handoff            | Run `pnpm run verify` in the background on the final tree. Review the diff while it runs. Wait for success. Run `pnpm run health` after verification for timing trends, dependency updates and possible duplicate functions. |

- Run one component, mutation or verification job at a time per checkout. Use separate worktrees for independent writers. If a checked input changes, rerun the affected job. A focused result can miss runtime imports, shared CSS and consumers outside the import graph.
- For a scoped task, list allowed paths or globs in `reports/sensors/scope.txt`, one per line. Status flags other changes for review. Include pre-existing work and remove the list at handoff. Three identical failure summaries trigger a stop reminder. Apply the repair limit even if logs differ.
- Use a known failing case first. Use `pnpm run test:browser --last-failed` only for diagnosis. For shared tokens, styles or fixtures, widen the scope. Keep the full result tied to the final tree.
- Review [source boundaries](source-checks.md) before adding a module. For repair budgets and handoff, follow [delivery](../.agents/skills/baui-delivery/SKILL.md).
