// @vitest-environment node
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { afterAll, expect, it } from "vitest";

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

// Each job logs its start and end to the shared log, waits, then exits with the given status.
const job = (cwd: string, log: string, name: string, { slots, status = 0 }: { slots?: string; status?: number } = {}) =>
	new Promise<number | null>((done) => {
		const step = `echo start ${name} >> ${log}; sleep 0.4; echo end ${name} >> ${log}; exit ${String(status)}`;
		const options = { cwd, env: { ...env, BAUI_HEAVY_SLOTS: slots }, stdio: "ignore" } as const;
		spawn("bash", [script, "sh", "-c", step], options).on("exit", done);
	});

const read = (log: string) => readFileSync(log, "utf8").trim().split("\n");

it("runs queued jobs one at a time in arrival order and returns each status", { timeout: 20_000 }, async () => {
	const cwd = clone();
	const log = join(cwd, "log");
	const jobs = [];
	for (const [index, name] of ["first", "second", "third"].entries()) {
		jobs.push(job(cwd, log, name, { slots: "1", status: index }));
		await delay(150);
	}
	expect(await Promise.all(jobs)).toEqual([0, 1, 2]);
	expect(read(log)).toEqual(["start first", "end first", "start second", "end second", "start third", "end third"]);
	expect(readdirSync(join(cwd, ".git/baui-heavy/queue"))).toEqual([]);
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
	await delay(150);
	const second = job(worktree, log, "second");
	await delay(150);
	const third = job(cwd, log, "third");
	await Promise.all([first, second, third]);
	const lines = read(log);
	expect(lines.slice(0, 2)).toEqual(["start first", "start second"]);
	expect(lines.indexOf("start third")).toBeGreaterThan(lines.indexOf("end first"));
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
	expect(run({ PATH: bin }).stderr).toContain("needs flock");
	symlinkSync(where("flock"), join(bin, "flock"));
	writeFileSync(join(bin, "date"), "#!/bin/sh\necho 1700000000N\n", { mode: 0o755 });
	const result = run({ PATH: bin });
	expect(result.status).toBe(2);
	expect(result.stderr).toContain("needs GNU date");
});
