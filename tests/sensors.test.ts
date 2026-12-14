// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { afterEach, expect, it } from "vitest";

import { component, unit } from "../tools/sensors/plan.ts";

const dirs: string[] = [];
afterEach(() => {
	for (const dir of dirs.splice(0)) {
		rmSync(dir, { recursive: true, force: true });
	}
});

const workspace = () => {
	const cwd = mkdtempSync(join(tmpdir(), "ui-proof-"));
	dirs.push(cwd);
	const env = { PATH: process.env["PATH"], HOME: cwd };
	execFileSync("git", ["init", "--quiet", "--initial-branch=main"], { cwd, env });
	writeFileSync(join(cwd, ".gitignore"), "reports/\nnode_modules/\n");
	mkdirSync(join(cwd, "node_modules"));
	const node = (...args: string[]) => spawnSync(process.execPath, args, { cwd, env, encoding: "utf8" });
	const run = (action: string, scope = "verify") => {
		const module = pathToFileURL(resolve("tools/sensors/run.ts")).href;
		const steps = [[[process.execPath, "-e", action]]];
		return node(
			"--input-type=module",
			"-e",
			`import {run} from '${module}'; if(!await run('${scope}', ${JSON.stringify(steps)}))process.exitCode=1;`,
		);
	};
	return { cwd, run, status: () => node(resolve("tools/sensors/status.ts")) };
};

it("rejects old evidence when a test edits an input during the run", () => {
	const { run, status } = workspace();
	const result = run(`require('fs').writeFileSync('new.ts', 'export {}')`);
	expect(result.status).toBe(1);
	expect(status().stdout).toContain("verify: stale");
});

it("does not confuse focused success or changed tool installations with a full pass", () => {
	const { cwd, run, status } = workspace();
	expect(run("process.exit(0)", "test").status).toBe(0);
	expect(status().status).toBe(2);
	expect(run("process.exit(0)").status).toBe(0);
	expect(status().status).toBe(0);
	writeFileSync(join(cwd, "node_modules/tool.js"), "");
	expect(status().status).toBe(2);
});

it("reports failures even when a previous run passed", () => {
	const { run, status } = workspace();
	expect(run("process.exit(0)").status).toBe(0);
	expect(run('throw Error("focus lost")').status).toBe(1);
	const result = status();
	expect(result.status).toBe(1);
	expect(result.stdout).toContain("focus lost");
});

it("flags repeated failures and unexpected files during a scoped task", () => {
	const { cwd, run, status } = workspace();
	for (let i = 0; i < 3; i++) {
		expect(run("process.exit(1)", "test").status).toBe(1);
	}
	writeFileSync(join(cwd, "reports/sensors/scope.txt"), "src/**\n");
	const result = status();
	expect(result.stdout).toContain("Repeated failure");
	expect(result.stderr).toContain(".gitignore");
});

it("supersedes a failed focused check only with a newer full pass", () => {
	const { run, status } = workspace();
	expect(run("process.exit(1)", "test").status).toBe(1);
	expect(run("process.exit(0)").status).toBe(0);
	expect(status().status).toBe(0);
	expect(run("process.exit(1)", "check").status).toBe(1);
	expect(status().status).toBe(1);
});

it("widens the unit run for global inputs and removes ambiguity in browser selection", () => {
	expect(unit(["tests/setup.ts"])).toContain("run");
	expect(unit(["package.json", "tests/version.test.ts"])).not.toContain("related");
	expect(unit(["tests/version.test.ts"])).toContain("tests/version.test.ts");
	expect(component("environment", "phone").flat(2)).toContain("--project=phone");
	expect(() => component("missing")).toThrow("Expected one e2e spec");
});
