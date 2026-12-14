import { expect, it } from "vitest";

import { releaseVersion } from "../tools/version.ts";

const root = "chore: Initialize";

it.each([
	[[root], "0.1.0"],
	[[root, "fix: Repair"], "0.1.1"],
	[[root, "docs: Explain"], "0.1.1"],
	[[root, "feat: Add"], "0.2.0"],
	[[root, "feat(menu): Add"], "0.2.0"],
	[[root, "feat!: Replace"], "1.0.0"],
	[[root, "refactor(api)!: Replace", "feat: Add", "ci: Run"], "1.1.1"],
	[[root, "fix: Correct feat: text and !: example"], "0.1.1"],
] as const)("versions trunk history %j", (history, expected) => {
	expect(releaseVersion("0.1.0", [...history])).toBe(expected);
});

it("rejects an invalid version before packaging", () => {
	expect(() => releaseVersion("bad", [root, "fix: Repair"])).toThrow("Invalid version: bad");
});
