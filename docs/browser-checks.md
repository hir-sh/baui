# Browser checks

Run `pnpm run test:browser` for all seven profiles. For one case, use `pnpm run test:browser --project=desktop -g 'Switch appearance'`. Full verification sets `BROWSER_REQUIRE_FULL=1` and rejects filters. CI also sets `BROWSER_SHARD`, such as `1/3`, so three jobs share the spec files and each runs its own in all profiles. Keep the configured reporters. Use `--add-reporter` for extra output.

Read `reports/browser/summary.json` for scope, status and missing checks. `reports/browser/results.json` holds Playwright results. Open `playwright-report/index.html` for failure screenshots and traces. A focused pass is partial evidence. All selected tests must pass on every attempt. Full runs require every spec and every discovered case in each profile, plus the [required examples](../e2e/required.ts).

## Add a case

- Copy the pattern in [environment.spec.ts](../e2e/environment.spec.ts). Import `test`, `expect` and `checkState` from [the fixture](../e2e/fixture.ts). `openFixture` serves only the local files you pass. Include styles and assets so axe can read them on the same origin.
- Call `checkState(page)` before closing an overlay or clearing an error. The final scan sees only the last state. Page errors, console errors and hydration warnings fail the test.
- Use [the checks](../e2e/checks.ts) on the focus outline and the whole tap target. Check the rendered colors after `setTheme`. Try long labels in RTL. Review sticky layers by eye because a visible outline can still sit behind another element.
- Repeat native actions on `noScripts` and `page`. The first context disables JavaScript and checks overflow. Axe needs script events, so it runs on the second page.
- Compare text-free controls in the pinned desktop Chromium. For an intentional change, inspect the diff first. Run `pnpm run test:browser --project=desktop -g 'Switch appearance' --update-snapshots=changed`, review the PNGs, then run again without the update flag.
