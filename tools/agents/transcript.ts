export interface AgentConfig {
	model: string;
	budgetUsd: number;
	tools: string[];
	allowedTools: string[];
}

// Read transcript events defensively. Claude Code adds fields between versions.
const field = (value: unknown, key: string): unknown =>
	typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;

const count = (value: unknown, key: string) => {
	const number = field(value, key);
	return typeof number === "number" ? number : 0;
};

const label = (value: unknown, key: string, fallback: string) => {
	const text = field(value, key);
	return typeof text === "string" ? text : fallback;
};

const parse = (line: string): unknown => {
	try {
		return JSON.parse(line) as unknown;
	} catch {
		return undefined;
	}
};

const toolCalls = (events: unknown[]): unknown[] =>
	events
		.filter((event) => field(event, "type") === "assistant")
		.flatMap((event): unknown[] => {
			const blocks: unknown = field(field(event, "message"), "content");
			return Array.isArray(blocks) ? blocks.filter((block) => field(block, "type") === "tool_use") : [];
		});

const target = (block: unknown) => {
	const input = field(block, "input");
	const value = ["file_path", "command", "pattern", "skill"].map((key) => field(input, key)).find(Boolean) ?? "";
	return typeof value === "string" ? value : JSON.stringify(value);
};

const tokens = (usage: unknown) => {
	const fresh = count(usage, "input_tokens") + count(usage, "cache_creation_input_tokens");
	return {
		inputTokens: fresh + count(usage, "cache_read_input_tokens"),
		uncachedInputTokens: fresh,
		outputTokens: count(usage, "output_tokens"),
	};
};

// Summarize a stream-json transcript: cost, turns and what the agent looked at.
export const summarizeTranscript = (text: string) => {
	const events = text.split("\n").map(parse);
	const result = events.findLast((event) => field(event, "type") === "result");
	const calls = toolCalls(events).map((call) => ({ name: label(call, "name", "unknown"), target: target(call) }));
	const tools: Record<string, number> = {};
	for (const { name } of calls) {
		tools[name] = (tools[name] ?? 0) + 1;
	}
	return {
		finished: result !== undefined && field(result, "is_error") !== true,
		stop: label(result, "subtype", "missing"),
		turns: count(result, "num_turns"),
		costUsd: count(result, "total_cost_usd"),
		durationMs: count(result, "duration_ms"),
		...tokens(field(result, "usage")),
		toolCalls: calls.length,
		tools,
		trace: calls.map((call) => `${call.name} ${call.target.slice(0, 160)}`),
	};
};

export type AgentSummary = ReturnType<typeof summarizeTranscript>;

export const agentArguments = (config: AgentConfig, prompt: string, mcp: string) => [
	"-p",
	prompt,
	"--model",
	config.model,
	"--output-format",
	"stream-json",
	"--verbose",
	"--no-session-persistence",
	"--setting-sources",
	"project,local",
	"--strict-mcp-config",
	"--mcp-config",
	mcp,
	"--permission-mode",
	"acceptEdits",
	"--permission-prompts",
	"none",
	"--max-budget-usd",
	String(config.budgetUsd),
	"--tools",
	config.tools.join(","),
	"--allowedTools",
	...config.allowedTools,
];
