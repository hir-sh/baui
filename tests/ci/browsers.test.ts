// @vitest-environment node
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { beforeEach, expect, it } from "vitest";

import { cwd, env } from "./fakes.ts";

const mirrors = join(cwd, "mirrors.txt");
const log = join(cwd, "playwright.log");
const bin = join(cwd, "node_modules/.bin");
mkdirSync(bin, { recursive: true });
writeFileSync(join(cwd, "sudo"), '#!/bin/sh\nexec "$@"\n', { mode: 0o755 });
// Logs what it is asked to do and what apt may do. A download from a slow mirror never ends.
writeFileSync(
	join(bin, "playwright"),
	`#!/bin/sh
echo "$* | $(cat "$APT_CONFIG" 2> /dev/null)" >> playwright.log
if [ "$1" = install-deps ] && head -n 1 mirrors.txt | grep -q slow; then exec sleep 60; fi
`,
	{ mode: 0o755 },
);
beforeEach(() => {
	rmSync(log, { force: true });
});

const install = (...list: string[]) => {
	writeFileSync(mirrors, list.map((name) => `http://${name}.example/ubuntu\n`).join(""));
	const { status, stdout } = spawnSync("bash", [resolve("tools/ci/browsers.sh"), "chromium", "webkit"], {
		cwd,
		encoding: "utf8",
		env: { ...env, APT_LIMIT: "1s", APT_MIRRORS: mirrors },
	});
	return {
		status,
		warnings: stdout.split("\n").filter((line) => line.startsWith("::warning::")).length,
		calls: readFileSync(log, "utf8").trim().split("\n"),
		mirrors: readFileSync(mirrors, "utf8"),
	};
};
const download = 'install-deps chromium webkit | APT::Get::Download-Only "true";';
const complete = "install --with-deps --only-shell chromium webkit |";

it("downloads the system packages before it installs them with the browsers", () => {
	expect(install("good", "other")).toEqual({
		status: 0,
		warnings: 0,
		calls: [download, complete],
		mirrors: "http://good.example/ubuntu\nhttp://other.example/ubuntu\n",
	});
});

it("goes on with the next mirror when a download takes too long", { timeout: 20_000 }, () => {
	expect(install("slow", "good", "other")).toEqual({
		status: 0,
		warnings: 1,
		calls: [download, download, complete],
		mirrors: "http://good.example/ubuntu\nhttp://other.example/ubuntu\n",
	});
});

it("keeps the last mirror and installs without a limit when every mirror is slow", { timeout: 20_000 }, () => {
	expect(install("slow", "slow-too")).toEqual({
		status: 0,
		warnings: 3,
		calls: [download, download, download, complete],
		mirrors: "http://slow-too.example/ubuntu\n",
	});
});
