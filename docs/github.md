# GitHub setup

1. Use a private repo with `main` as default. Allow rebase merges, automatic branch deletion and private GitHub Packages. Give Actions read access by default. Keep workflow approval of PRs off.
2. Set the repository Actions variable `GATE_REVIEWERS` to comma-separated GitHub logins without `@`. Use maintainers with write access. Assign the same people in [CODEOWNERS](../.github/CODEOWNERS). Use at least two if they also author changes. The author and last pusher must have an independent reviewer. Keep the reviewer's account and credentials separate from the authoring agent.
3. After the first push, open a test PR. Confirm `conventions`, `gate-integrity` and `verify` run. Import [the ruleset](../.github/main.ruleset.json) under **Settings > Rules > Rulesets**. Check that `main` requires all three from GitHub Actions, a current branch, owner approval and resolved threads. Confirm a new push clears approval. Keep the bypass list empty. Changes to the JSON need a matching update in Settings.
4. Enable **Allow auto-merge** only after these checks work. For an authorized merge, select **Enable auto-merge > Rebase and merge** on the PR. GitHub waits for review and checks. This setup uses direct rebase merges, not a merge queue.

## Changing a gate

- [Review](../.github/workflows/review.yml) runs on trusted `main`. It fetches PR objects for Git to read. Never check out, install or run PR code in this workflow. Edits rerun these small checks separately from verification.
- The [diff check](../tools/ci/integrity.js) lists protected files, including deletions and renames. These include configs, thresholds, workflows, sensors, tests, fixtures, `ref/` and [API baselines](package-checks.md). Explain the intended change and show before and after evidence. Keep the version seed fixed. Never weaken checks to pass a build.
- Ask a listed reviewer to inspect the diff and approve the current head commit. In **Actions > Review**, rerun the failed `gate-integrity` job for that commit. It reads live reviews. Missing configuration, stale approval or a different reviewer blocks protected changes. A new push needs fresh review. Verify that GitHub still shows owner approval before merging.

## After merge

- Open **Quality** for the exact `main` push. Its `publish` job downloads the verified archive, checks its scope and commit, publishes it, then downloads the exact version with an empty cache. Report the version, SHA and SHA-512 from the job summary only after the bytes match. If readback fails, check the registry before retrying. A version may already exist.
- On Mondays at 04:17 UTC, or via **Run workflow** on `main`, Quality runs `pnpm run health` after verification. Download `quality-reports` within seven days and open `reports/sensors/health.json`.
