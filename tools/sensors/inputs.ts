import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync } from "node:fs";
import { join } from "node:path";

const gitFiles = (...args: string[]) =>
	execFileSync("git", [...args, "-z"], { encoding: "utf8", maxBuffer: 16_000_000 })
		.split("\0")
		.filter(Boolean);

export const head = () => {
	const result = spawnSync("git", ["rev-parse", "--verify", "HEAD"], { encoding: "utf8" });
	return result.status === 0 ? result.stdout.trim() : "unborn";
};

export const changes = () => {
	const base = spawnSync("git", ["merge-base", "HEAD", "origin/main"], { encoding: "utf8" });
	const tracked = base.status === 0 ? [base.stdout.trim()] : [head()];
	const untracked = gitFiles("ls-files", "--others", "--exclude-standard");
	if (tracked[0] === "unborn") {
		return gitFiles("ls-files", "--cached", "--others", "--exclude-standard");
	}
	return [...new Set([...gitFiles("diff", "--name-only", "--no-renames", ...tracked), ...untracked])];
};

const manifest = (path: string) => {
	if (!existsSync(path)) {
		return [path, "deleted"];
	}
	const stat = lstatSync(path, { bigint: true });
	const data = stat.isSymbolicLink() ? readlinkSync(path) : readFileSync(path);
	return [path, String(stat.mode), String(stat.ctimeNs), createHash("sha256").update(data).digest("hex")];
};

// Local push reuse also checks the installed tools, not just the declared versions. pnpm hard-links
// these files from one store, so an install in another worktree adds links and moves their ctime.
// A file this worktree replaces gets a new inode, and a rewrite moves its size or mtime.
const installed = function* (dir: string): Generator<string> {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (dir === "node_modules" && /^\.(?:cache|vite|vite-temp|vitest-cache)$/u.test(entry.name)) {
			continue;
		}
		const file = join(dir, entry.name);
		if (entry.isDirectory()) {
			yield* installed(file);
		} else {
			const { dev, ino, mtimeNs, size } = lstatSync(file, { bigint: true });
			yield `${[file, dev, ino, size, mtimeNs].join(":")}\n`;
		}
	}
};

export const revision = (deep = false) => {
	const hash = createHash("sha256");
	const environment = Object.entries(process.env)
		.filter(([name]) =>
			/^(?:CI|BASE_SHA|HEAD_SHA|NODE_OPTIONS|TZ|LANG|GITHUB_REPOSITORY|GITHUB_EVENT_NAME|GITHUB_ACTIONS|PR_TITLE|PLAYWRIGHT_.*|npm_config_.*|pnpm_config_.*)$/iu.test(
				name,
			),
		)
		.sort(([a], [b]) => a.localeCompare(b, "en"));
	hash.update(JSON.stringify([head(), process.version, process.platform, process.arch, environment]));
	const files = gitFiles("ls-files", "--cached", "--others", "--exclude-standard");
	files.push("node_modules/.pnpm/lock.yaml");
	for (const file of files.sort()) {
		hash.update(JSON.stringify(manifest(file)));
	}
	if (deep) {
		for (const file of installed("node_modules")) {
			hash.update(file);
		}
	}
	return hash.digest("hex");
};
