# GitHub setup

AI agents author, review and merge every change. No person takes part after setup, so three accounts keep the gates independent:

- **Author:** agents open and merge pull requests with a token that has no admin rights. They cannot change settings, rules, secrets or variables.
- **Gate reviewer:** a separate machine account approves. Its token lives in the `gate-review` environment, which only `main` may use, so only the Review workflow on `main` can read it.
- **Owner:** sets up the repository once and keeps admin rights.

1. Use a private repo with `main` as default. Allow rebase merges, automatic branch deletion, auto-merge and private GitHub Packages. Give Actions read access by default. Keep workflow approval of PRs off. Rulesets and environments on private repositories need GitHub Pro or a paid organization plan.
2. Create the gate reviewer account and add it as a collaborator with write access. Create a classic token with the `repo` scope for it. Under **Settings > Environments**, create `gate-review` and limit its deployment branches and tags to `main`. Store the token there as `GATE_REVIEWER_TOKEN`, with `CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token` or an `ANTHROPIC_API_KEY`. Never store them as repository or Dependabot secrets, which every branch can read. Set the Actions variable `GATE_REVIEWERS` to its login. Put the same login in [CODEOWNERS](../.github/CODEOWNERS).
3. Give the authoring agents a fine-grained token for this repository only: read and write for contents, pull requests, issues and workflows, read for actions. Leave out administration, environments, secrets and variables.
4. Open a test PR. Confirm `conventions`, `ai-review`, `gate-integrity` and `verify` run and the reviewer reviews the head commit. Confirm a Dependabot PR gets a review too. Import [the ruleset](../.github/main.ruleset.json) under **Settings > Rules > Rulesets**. Check that `main` requires all three checks from GitHub Actions, a current branch, code owner approval and resolved threads. Confirm a new push clears approval. Keep the bypass list empty. Changes to the JSON need a matching update in Settings.
5. Agents merge with **Enable auto-merge > Rebase and merge**. GitHub waits for review and checks. This setup uses direct rebase merges, not a merge queue.

## Changing a gate

- [Review](../.github/workflows/review.yml) runs on trusted `main`. It fetches PR objects for Git to read. Never check out, install or run PR code in this workflow. Edits rerun these small checks separately from verification.
- The [diff check](../tools/ci/integrity.js) lists protected files, including deletions and renames. These include configs, thresholds, workflows, sensors, tests, fixtures, `ref/` and [API baselines](package-checks.md). Explain the intended change and show before and after evidence. Keep the version seed fixed. Never weaken checks to pass a build.
- `ai-review` runs [the gate reviewer](../tools/ci/review.md) on every push. The model reads `main` and the PR's diff, commits and description with file tools only. It gets no shell and no GitHub token, and a separate step posts its verdict. It checks safety, correctness and code quality. It approves the exact head commit or requests changes with file and line. Smaller quality points come as suggestions and do not block. Only a well-formed verdict posts a review. `gate-integrity` runs after it and reads live reviews. Missing configuration, stale approval or a different reviewer blocks protected changes. When the reviewer posted no verdict, close and reopen the PR to review it again.

## After merge

- Open **Quality** for the exact `main` push. It verifies in full before the `publish` job runs. The `publish` job downloads the archive, checks its scope and commit, publishes it, then downloads the exact version with an empty cache. Report the version, SHA and SHA-512 from the job summary only after the bytes match. If readback fails, check the registry before retrying. A version may already exist.
- A failed run on `main` opens or updates the `quality-failure` issue. The next passing run closes it. Work from that issue.
- On Mondays at 04:17 UTC, or via **Run workflow** on `main`, Quality verifies in full and runs `pnpm run health`. The `health` issue then shows the report.
