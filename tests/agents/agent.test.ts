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

// A server in a process group of its own, as a shell leaves it behind.
const serve = async (app: string) => {
	const folder = join(root, app, "node_modules");
	mkdirSync(folder, { recursive: true });
	const file = join(folder, "server.cjs");
	writeFileSync(file, 'process.stdout.write("ready"); setInterval(() => {}, 1000);');
	const server = spawn(process.execPath, [file], { detached: true, stdio: ["ignore", "pipe", "ignore"] });
	const ended = new Promise((done) =>
		server.on("exit", (_, signal) => {
			done(signal);
		}),
	);
	await new Promise((ready) => server.stdout.once("data", ready));
	return { ended, server };
};

it("stops the servers an agent left in its app and no others", async () => {
	const [left, other] = await Promise.all([serve("app"), serve("other")]);
	stopLeftovers(join(root, "app"));
	expect(await left.ended).toBe("SIGTERM");
	expect(other.server.exitCode ?? other.server.signalCode).toBeNull();
});
