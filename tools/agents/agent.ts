import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { childEnv } from "./app.ts";
import { agentArguments, type AgentConfig, summarizeTranscript } from "./transcript.ts";

// Run the agent headless in the app. Only the app's own project settings and skills apply.
export const runAgent = (cwd: string, out: string, config: AgentConfig, prompt: string) => {
	const mcp = join(out, "mcp.json");
	writeFileSync(mcp, JSON.stringify({ mcpServers: {} }));
	const transcript = join(out, "transcript.jsonl");
	const run = spawnSync("claude", agentArguments(config, prompt, mcp), {
		cwd,
		env: childEnv(),
		encoding: "utf8",
		maxBuffer: 256 * 1024 * 1024,
		timeout: 45 * 60 * 1000,
		stdio: ["ignore", "pipe", "pipe"],
	});
	writeFileSync(transcript, run.stdout);
	if (run.stderr.trim() !== "") {
		writeFileSync(join(out, "agent-stderr.txt"), run.stderr);
	}
	return summarizeTranscript(readFileSync(transcript, "utf8"));
};
