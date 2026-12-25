// @vitest-environment node
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, expect, it } from "vitest";

import { stopLeftovers } from "../../tools/agents/agent.ts";

const root = mkdtempSync(join(tmpdir(), "agent-test-"));
afterAll(() => {
	stopLeftovers(join(root, "other"));
	rmSync(root, { recursive: true, force: true });
});

const start = (file: string) => {
	const server = spawn(process.execPath, [file], { detached: true, stdio: ["pipe", "pipe", "ignore"] });
	const { stdin, stdout } = server;
	return {
		ended: new Promise((done) =>
			server.on("exit", (_, signal) => {
				done(signal);
			}),
		),
		stdin,
		stdout,
	};
};

// A server in a process group of its own, as a shell leaves it behind. It repeats what it is sent.
const serve = async (app: string) => {
	const folder = join(root, app, "node_modules");
	mkdirSync(folder, { recursive: true });
	const file = join(folder, "server.cjs");
	writeFileSync(file, 'process.stdout.write("ready"); process.stdin.pipe(process.stdout);');
	const { stdin, stdout, ...server } = start(file);
	const answer = () =>
		new Promise((done) =>
			stdout.once("data", (data: Buffer) => {
				done(String(data));
			}),
		);
	expect(await answer()).toBe("ready");
	const ask = (text: string) => {
		stdin.write(text);
		return answer();
	};
	return { ask, ...server };
};

// The folder has a sign with a meaning in patterns, as in a label such as v2+kit.
it("stops the servers an agent left in its app and no others", async () => {
	const [left, other] = await Promise.all([serve("v2+kit"), serve("other")]);
	stopLeftovers(join(root, "v2+kit"));
	expect(await left.ended).toBe("SIGTERM");
	expect(await Promise.race([other.ask("still here"), other.ended])).toBe("still here");
});
