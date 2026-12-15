// The version bump of one trunk commit, by its subject. Release notes group commits by the same rule.
export const increment = (subject: string) => {
	if (/^[^:]+!:/u.test(subject)) {
		return "major";
	}
	if (/^feat[(:]/u.test(subject)) {
		return "minor";
	}
	return "patch";
};
