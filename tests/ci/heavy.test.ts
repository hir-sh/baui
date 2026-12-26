// @vitest-environment node
import { execFileSync, spawn, spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterAll, expect, it, vi } from "vitest";

const script = resolve("tools/sensors/heavy.sh");
const root = mkdtempSync(join(tmpdir(), "ui-heavy-"));
afterAll(() => {
	rmSync(root, { recursive: true, force: true });
});

// Only PATH and HOME pass through. Git hooks set GIT_DIR, which would point every git call here at the real clone.
const env = { PATH: process.env["PATH"], HOME: root };
const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, env });
let clones = 0;
const clone = () => {
	clones += 1;
	const cwd = join(root, String(clones));
	mkdirSync(cwd);
	git(cwd, "init", "--quiet");
	return cwd;
};

// Each job logs its start, runs until the file "go" exists, logs its end and exits with the given status.
const job = (cwd: string, log: string, name: string, { slots, status = 0 }: { slots?: string; status?: number } = {}) =>
	new Promise<number | null>((done) => {
		const wait = `until [ -e ${log}.go ]; do sleep 0.02; done`;
		const step = `echo start ${name} >> ${log}; ${wait}; echo end ${name} >> ${log}; exit ${String(status)}`;
		const options = { cwd, env: { ...env, BAUI_HEAVY_SLOTS: slots }, stdio: "ignore" } as const;
		spawn("bash", [script, "sh", "-c", step], options).on("exit", done);
	});

const read = (log: string) => (existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : []);
const waiting = (cwd: string) => {
	const queue = join(cwd, ".git/baui-heavy/queue");
	return existsSync(queue) ? readdirSync(queue) : [];
};

// Waits for what a job does instead of a fixed time, so a busy machine cannot change the order.
const reaches = (state: () => unknown, value: unknown) =>
	vi.waitFor(() => {
		expect(state()).toEqual(value);
	}, 15_000);

it("runs queued jobs one at a time in arrival order and returns each status", { timeout: 20_000 }, async () => {
	const cwd = clone();
	const log = join(cwd, "log");
	const jobs = [job(cwd, log, "first", { slots: "1", status: 0 })];
	await reaches(() => [read(log), waiting(cwd).length], [["start first"], 0]);
	for (const [index, name] of ["second", "third"].entries()) {
		jobs.push(job(cwd, log, name, { slots: "1", status: index + 1 }));
		await reaches(() => waiting(cwd).length, index + 1);
	}
	expect(read(log)).toEqual(["start first"]);
	writeFileSync(`${log}.go`, "");
	expect(await Promise.all(jobs)).toEqual([0, 1, 2]);
	expect(read(log)).toEqual(["start first", "end first", "start second", "end second", "start third", "end third"]);
	expect(waiting(cwd)).toEqual([]);
});

it("runs two jobs at once by default and shares slots across worktrees", { timeout: 20_000 }, async () => {
	const cwd = clone();
	const worktree = join(cwd, "linked");
	git(
		cwd,
		"-c",
		"user.name=Test",
		"-c",
		"user.email=test@example.com",
		"commit",
		"--quiet",
		"--allow-empty",
		"-m",
		"chore: Start",
	);
	git(cwd, "worktree", "add", "--quiet", "--detach", worktree);
	const log = join(cwd, "log");
	const first = job(cwd, log, "first");
	await reaches(() => read(log), ["start first"]);
	const second = job(worktree, log, "second");
	await reaches(() => read(log), ["start first", "start second"]);
	const third = job(cwd, log, "third");
	await reaches(() => waiting(cwd).length, 1);
	expect(read(log)).toEqual(["start first", "start second"]);
	writeFileSync(`${log}.go`, "");
	await Promise.all([first, second, third]);
	const lines = read(log);
	expect(lines.indexOf("start third")).toBeGreaterThan(lines.findIndex((line) => line.startsWith("end")));
	expect(lines).toHaveLength(6);
	expect(readdirSync(join(cwd, ".git/baui-heavy")).sort()).toEqual(["queue", "slot-1.lock", "slot-2.lock"]);
});

it("drops the ticket of a waiter that died", { timeout: 20_000 }, async () => {
	const cwd = clone();
	const queue = join(cwd, ".git/baui-heavy/queue");
	mkdirSync(queue, { recursive: true });
	const dead = spawn("true");
	await new Promise((done) => dead.on("exit", done));
	writeFileSync(join(queue, `0000000000000000001-${String(dead.pid)}`), "");
	const log = join(cwd, "log");
	writeFileSync(`${log}.go`, "");
	expect(await job(cwd, log, "only", { slots: "1" })).toBe(0);
	expect(read(log)).toEqual(["start only", "end only"]);
	expect(readdirSync(queue)).toEqual([]);
});

it("stops with a message instead of waiting forever on bad input or missing tools", () => {
	const cwd = clone();
	const bin = join(cwd, "bin");
	mkdirSync(bin);
	const where = (tool: string) =>
		execFileSync("bash", ["-c", `command -v ${tool}`], { env, encoding: "utf8" }).trim();
	const bash = where("bash");
	const run = (extra: Record<string, string>) =>
		spawnSync(bash, [script, "true"], { cwd, env: { ...env, ...extra }, encoding: "utf8" });
	for (const slots of ["0", "two", "-1"]) {
		const result = run({ BAUI_HEAVY_SLOTS: slots });
		expect(result.status).toBe(2);
		expect(result.stderr).toContain(`not '${slots}'`);
	}
	expect(run({ GIT_DIR: join(cwd, "none") }).stderr).toContain("inside a Git repository");
	expect(run({ PATH: bin }).stderr).toContain("needs flock");
	symlinkSync(where("flock"), join(bin, "flock"));
	writeFileSync(join(bin, "date"), "#!/bin/sh\necho 1700000000N\n", { mode: 0o755 });
	const result = run({ PATH: bin });
	expect(result.status).toBe(2);
	expect(result.stderr).toContain("needs GNU date");
});
