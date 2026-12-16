---
name: baui-delivery
description: Use for autonomous BAUI work, resuming a task, independent review, PR monitoring or delivery through publication.
---

# Deliver one outcome

1. Record the requested outcome, protected behavior, scope, proof and requested stopping point. Use `reports/sensors/handoff.md` for work across sessions. On takeover compare the current diff, untracked files, base and head with that record. Drop obsolete assumptions. Preserve unrelated work.
2. Reproduce the issue. Use [focused checks](../../../docs/sensors.md) as you edit. Start long checks in the background once inputs are stable. Review the diff or prepare evidence while they run. Never use a partial or stale result as full proof.
3. Fix the cause and run the failed case first. After two failed repairs of the same finding without new evidence, mark the task blocked. Record the exact failure, attempts, next experiment and input ID. Continue only independent work. Never weaken a check or update its baseline to make it pass.
4. For behavior or API changes request independent read-only review. Provide intent, exclusions, diff base, current revision, checks and untracked paths. Ask for file, line, consequence and reproduction. For shared high-impact changes split review by behavior, accessibility and API. No nested review. Validate findings. Ignore style-only preferences. Review only later edits and outstanding findings on follow-up. Stop after three rounds. Unresolved material findings block delivery.
5. Check the final revision with the full verification: the `verify` check on GitHub after a push, or `pnpm run verify` when delivery stays local. Record proof, known gaps and the next action. Stop locally unless the user requested external delivery. Follow team approval and push rules at every boundary.

## PR delivery

- Before submitting, review the diff against current `main`. Draft the problem, fix and evidence. Check for an existing PR. Use the [trunk rules](../../../CONTRIBUTING.md#trunk-and-releases).
- Run `pnpm run pr:watch <number>` once in the background. Recheck review threads and the live base and head before acting. A changed revision invalidates prior readiness. Recheck the new diff and restart monitoring. Report an outstanding approval separately from test failures.
- For review-only delivery leave the PR open. For explicitly authorized merging, use protected rebase merge after all checks and independent approval. Do not bypass protection. A merged PR is not a published package: confirm the release job succeeded for the merge SHA and report its exact package version.
