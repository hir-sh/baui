import { execFileSync, spawnSync } from "node:child_process";

import manifest from "../../package.json" with { type: "json" };
import { releaseVersion } from "../version.ts";

const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }).trim();

const zero = "0".repeat(40);

const revision = (local: boolean) => {
	if (local && spawnSync("git", ["rev-parse", "--verify", "HEAD"]).status !== 0) {
		return { gitHead: zero, version: manifest.version };
	}
	if (git("rev-parse", "--is-shallow-repository") !== "false") {
		throw new Error("Release versioning requires full Git history");
	}
	const gitHead = git("rev-parse", "HEAD");
	// The release before this commit: the latest version tag among its first parents.
	const found = spawnSync(
		"git",
		["describe", "--tags", "--abbrev=0", "--first-parent", "--match", "v[0-9]*.[0-9]*.[0-9]*", `${gitHead}^`],
		{ encoding: "utf8" },
	);
	const previous = found.status === 0 ? found.stdout.trim() : undefined;
	const subjects =
		previous === undefined
			? []
			: git("log", "--first-parent", "--format=%s", `${previous}..${gitHead}`).split("\n");
	return { gitHead, version: releaseVersion(manifest.version, previous?.slice(1), subjects) };
};

const repository = () => {
	const { CI, GITHUB_ACTIONS, GITHUB_REPOSITORY: repo } = process.env;
	if (repo === undefined && CI !== "true" && GITHUB_ACTIONS !== "true") {
		return undefined;
	}
	if (repo === undefined || !/^[\w-]+\/[\w.-]+$/u.test(repo)) {
		throw new Error("Set GITHUB_REPOSITORY to owner/repository");
	}
	return repo;
};

export const packageManifest = () => {
	const repo = repository();
	const owner = repo?.slice(0, repo.indexOf("/")).toLowerCase() ?? "local";
	const { exports, name, peerDependencies, peerDependenciesMeta, type } = manifest;
	const pkg = {
		name: `@${owner}/${name}`,
		description: manifest.description,
		license: manifest.license,
		bin: manifest.bin,
		...revision(repo === undefined),
		type,
		exports: { ...exports, "./catalog.json": "./catalog.json" },
		peerDependencies,
		peerDependenciesMeta,
		sideEffects: ["**/*.css"],
	};
	if (repo === undefined) {
		return { ...pkg, private: true };
	}
	return {
		...pkg,
		repository: { type: "git", url: `git+https://github.com/${repo}.git` },
		publishConfig: { registry: "https://npm.pkg.github.com", access: "restricted" },
	};
};

const sha = (value: string | undefined): value is string => value !== undefined && /^[0-9a-f]{40}$/u.test(value);

export const baseline = () => {
	const { BASE_SHA: base, GITHUB_EVENT_NAME: event, HEAD_SHA: head } = process.env;
	const required = event === "push" || event === "pull_request";
	if (!required && ![base, head].some(Boolean)) {
		return undefined;
	}
	if (!sha(base) || !sha(head) || head === zero) {
		throw new Error("Expected BASE_SHA and HEAD_SHA for the package check");
	}
	if (base === zero) {
		return undefined;
	}
	const subjects = git("log", "--format=%s", `${base}..${head}`).split("\n");
	return { report: git("show", `${base}:api/public.json`), subjects };
};

export const checkBreaking = (changes: string[], subjects: string[], title?: string) => {
	if (changes.length === 0) {
		return;
	}
	const marked = (subject: string) => /^[^:\n]+!:/u.test(subject);
	if (!subjects.some(marked) || (title !== undefined && !marked(title))) {
		throw new Error(`Breaking API change: ${changes.join(", ")}. Use !: in the commit subject and PR title.`);
	}
};
