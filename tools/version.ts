import semver from "semver";

import { increment } from "./bump.ts";

// Each release bumps the previous release once, by the largest change among its commits. Without
// a previous release, the seed is the first version. A retry of the same SHA finds the same release.
export const releaseVersion = (seed: string, previous: string | undefined, subjects: string[]): string => {
	const bump = (["major", "minor"] as const).find((kind) => subjects.some((subject) => increment(subject) === kind));
	const next = previous === undefined ? semver.valid(seed) : semver.inc(previous, bump ?? "patch");
	if (next === null) {
		throw new Error(`Invalid version: ${previous ?? seed}`);
	}
	return next;
};
