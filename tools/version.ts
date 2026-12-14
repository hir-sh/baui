import semver from "semver";

const increment = (subject: string) => {
	if (/^[^:]+!:/u.test(subject)) {
		return "major";
	}
	if (/^feat[(:]/u.test(subject)) {
		return "minor";
	}
	return "patch";
};

// Replay the linear trunk. A retry of the same SHA always produces the same version.
export const releaseVersion = (initial: string, subjects: string[]): string =>
	subjects.slice(1).reduce((version, subject) => {
		const next = semver.inc(version, increment(subject));
		if (next === null) {
			throw new Error(`Invalid version: ${version}`);
		}
		return next;
	}, initial);
