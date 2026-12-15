import { execFileSync, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";

import { increment } from "../bump.ts";

// Each published version gets a tag on its commit and a release. The notes group the commits
// since the previous release by the rule in tools/bump.ts, so they match the version jump.
const { GITHUB_REPOSITORY, GITHUB_SERVER_URL, GITHUB_SHA, INTEGRITY, PACKAGE, RUNNER_TEMP, VERSION } = process.env;
if (!/^\d+\.\d+\.\d+$/u.test(VERSION ?? "") || !PACKAGE || !INTEGRITY || !GITHUB_SHA) {
	throw new Error("Set PACKAGE, VERSION, INTEGRITY and GITHUB_SHA from the publish job");
}
const tag = `v${VERSION}`;
const site = `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}`;
const run = (command, ...args) => execFileSync(command, args, { encoding: "utf8", maxBuffer: 1 << 24 }).trim();
const quiet = (command, ...args) => spawnSync(command, args, { encoding: "utf8" });
const api = (path, ...args) => JSON.parse(run("gh", "api", path, ...args));

const header = /^[a-z]+(?:\(([a-z0-9][a-z0-9-]*)\))?!?: (\S.*)$/u;
const sections = [
	["Breaking changes\n\nEach linked pull request explains the migration.", (commit) => commit.bump === "major"],
	["Features", (commit) => commit.bump === "minor"],
	["Fixes", (commit) => /^(?:fix|perf|revert)[(:]/u.test(commit.subject)],
];

// Subjects are plain text: Markdown and HTML show literally, and each whole mention sits in code,
// which notifies nobody. Backticks outside mentions are escaped, so the code spans stay paired.
const plain = (text) =>
	text
		.split(/(@[\w./-]+)/u)
		.map((part, index) => (index % 2 === 1 ? `\`${part}\`` : part.replace(/[\\`*_[\]<>~|&]/gu, "\\$&")))
		.join("");

// The link is a convenience. Without a merged pull request, or when the lookup fails, use the commit.
const pull = (sha) => {
	const found = quiet("gh", "api", `repos/${GITHUB_REPOSITORY}/commits/${sha}/pulls`);
	const number = found.status === 0 ? JSON.parse(found.stdout).find((item) => item.merged_at)?.number : undefined;
	return number ? `#${number}` : sha.slice(0, 7);
};

const parse = (line) => {
	const [sha, subject] = line.split("\u001f");
	const [, scope, text] = header.exec(subject) ?? [];
	return { subject, bump: increment(subject), scope, text: text ?? subject, link: pull(sha) };
};

const item = (commit) => {
	const label = commit.scope ? `**${commit.scope}:** ` : "";
	return `- ${label}${plain(commit.text)} (${commit.link})`;
};

const pattern = "v[0-9]*.[0-9]*.[0-9]*";
const previous = () => {
	const found = quiet("git", "describe", "--tags", "--abbrev=0", "--match", pattern, "--exclude", tag, GITHUB_SHA);
	return found.status === 0 ? found.stdout.trim() : undefined;
};

// Each commit lands in the first section it matches. The rest are internal.
const grouped = (commits) => {
	const listed = new Set();
	const parts = [];
	for (const [title, matches] of sections) {
		const picked = commits.filter((commit) => !listed.has(commit) && matches(commit));
		picked.forEach((commit) => listed.add(commit));
		if (picked.length > 0) {
			parts.push(`## ${title}\n\n${picked.map(item).join("\n")}`);
		}
	}
	return { parts, internal: commits.filter((commit) => !listed.has(commit)) };
};

const notes = (since) => {
	const range = since ? `${since}..${GITHUB_SHA}` : GITHUB_SHA;
	const lines = run("git", "log", "--first-parent", "--reverse", "--format=%H%x1f%s", range);
	const { internal, parts } = grouped(lines.split("\n").filter(Boolean).map(parse));
	if (parts.length === 0) {
		parts.push("No changes for package users.");
	}
	if (internal.length > 0) {
		const list = internal.map((commit) => `- ${plain(commit.subject)} (${commit.link})`).join("\n");
		parts.push(`<details><summary>Internal changes (${internal.length})</summary>\n\n${list}\n\n</details>`);
	}
	const changes = since ? `${site}/compare/${since}...${tag}` : `${site}/commits/${tag}`;
	const footer = `Install \`${PACKAGE}@${VERSION}\` from GitHub Packages. Built from ${GITHUB_SHA}, tarball integrity \`${INTEGRITY}\`.\n\n**All changes:** ${changes}`;
	return [since ? "" : "First release.", ...parts, footer].filter(Boolean).join("\n\n");
};

const released = () => {
	const found = quiet("gh", "api", `repos/${GITHUB_REPOSITORY}/releases/tags/${tag}`);
	if (found.status !== 0 && !found.stderr.includes("HTTP 404")) {
		throw new Error(`Cannot look up the release ${tag}: ${found.stderr}`);
	}
	return found.status === 0;
};

// A rerun of an older release must not take Latest from a newer one further down the trunk.
const latest = () =>
	!run("git", "tag", "--list", pattern, "--contains", GITHUB_SHA)
		.split("\n")
		.some((name) => name && name !== tag);

// Release tags never move. A tag on another commit needs the owner, so stop instead of guessing.
const existing = quiet("git", "rev-parse", "-q", "--verify", `refs/tags/${tag}^{commit}`).stdout.trim();
if (existing && existing !== GITHUB_SHA) {
	throw new Error(`${tag} already points to ${existing}, not ${GITHUB_SHA}. See docs/github.md`);
}
if (existing && released()) {
	process.stdout.write(`${tag} is already released\n`);
} else {
	const file = join(RUNNER_TEMP ?? tmpdir(), `release-notes-${tag}.md`);
	writeFileSync(file, notes(previous()));
	const release = api(
		`repos/${GITHUB_REPOSITORY}/releases`,
		"-f",
		`tag_name=${tag}`,
		"-f",
		`target_commitish=${GITHUB_SHA}`,
		"-f",
		`name=${tag}`,
		"-F",
		`body=@${file}`,
		"-f",
		`make_latest=${latest()}`,
	);
	process.stdout.write(`Released ${tag}: ${release.html_url}\n`);
}
