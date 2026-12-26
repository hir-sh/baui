const pattern = /^(?:feat|fix|chore|hotfix)\/(?:[A-Z][A-Z0-9]+-\d+-)?[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/** Fails for a branch name that no pull request may have. */
export const checkBranch = (branch: string) => {
	if (!pattern.test(branch)) {
		throw new Error("Use a short feat/, fix/, chore/ or hotfix/ branch from main");
	}
};
