import { expect, it } from "vitest";

import { releaseVersion } from "../tools/version.ts";

it("starts at the seed without a previous release", () => {
	expect(releaseVersion("0.1.0", undefined, ["chore: Initialize", "feat: Add"])).toBe("0.1.0");
});

it.each([
	[["fix: Repair"], "2.10.3"],
	[["docs: Explain", "ci: Run"], "2.10.3"],
	[["fix: Repair", "feat: Add", "feat(menu): Add"], "2.11.0"],
	[["feat: Add", "refactor(api)!: Replace", "fix: Repair"], "3.0.0"],
	[["feat!: Replace", "feat: Add"], "3.0.0"],
	[["fix: Correct feat: text and !: example"], "2.10.3"],
] as const)("bumps 2.10.2 once for %j", (subjects, expected) => {
	expect(releaseVersion("0.1.0", "2.10.2", [...subjects])).toBe(expected);
});

it.each([
	["bad", undefined],
	["0.1.0", "bad"],
] as const)("rejects an invalid version before packaging", (seed, previous) => {
	expect(() => releaseVersion(seed, previous, ["fix: Repair"])).toThrow("Invalid version: bad");
});
