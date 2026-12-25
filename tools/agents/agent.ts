import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { childEnv } from "./app.ts";
import { agentArguments, type AgentConfig, summarizeTranscript } from "./transcript.ts";

/** Stops what the agent left running in the app, such as a dev server that would keep its port and slow down later runs. */
export const stopLeftovers = (cwd: string) => {
	// pkill reads the path as a pattern.
	const path = resolve(cwd).replaceAll(/[$()*+.?[\\\]^{|}]/gu, String.raw`\$&`);
	const { error } = spawnSync("pkill", ["-f", `${path}/node_modules/`]);
	if (error) {
		throw error;
	}
};

// Run the agent headless in the app. Only the app's own project settings and skills apply.
export const runAgent = (cwd: string, out: string, config: AgentConfig, prompt: string) => {
	const mcp = join(out, "mcp.json");
	writeFileSync(mcp, JSON.stringify({ mcpServers: {} }));
	const transcript = join(out, "transcript.jsonl");
	const run = spawnSync("claude", agentArguments(config, prompt, mcp), {
		cwd,
		// A dev server that the agent left running would hold up the end of the run for ten minutes.
		env: { ...childEnv(), CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS: "60000" },
		encoding: "utf8",
		maxBuffer: 256 * 1024 * 1024,
		timeout: 45 * 60 * 1000,
		stdio: ["ignore", "pipe", "pipe"],
	});
	writeFileSync(transcript, run.stdout);
	stopLeftovers(cwd);
	if (run.stderr.trim() !== "") {
		writeFileSync(join(out, "agent-stderr.txt"), run.stderr);
	}
	return summarizeTranscript(readFileSync(transcript, "utf8"));
};
