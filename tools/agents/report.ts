import type { SourceSummary } from "./metrics.ts";
import type { AgentSummary } from "./transcript.ts";

export interface TaskResult {
	label: string;
	task: string;
	agent: AgentSummary;
	build: { ok: boolean; bundled: boolean; typeErrors: number; errors: string[] };
	shots: { viewport: string; overflow: number; errors: string[]; axe: { id: string; nodes: number }[] }[];
	source: SourceSummary;
	addedDependencies: string[];
	/** The rules of `baui-catalog check` that the finished page breaks, without those that only ask to look again. */
	check?: string[];
	judge?: { total: number; scores: Record<string, { score: number; evidence: string }> };
}

export const isTaskResult = (value: unknown): value is TaskResult =>
	typeof value === "object" &&
	value !== null &&
	["agent", "build", "shots", "source"].every((key) => typeof Reflect.get(value, key) === "object");

/** What the command counts as "to fix". */
export const rulesToFix = (found: readonly { look: boolean; name: string }[]) =>
	found.filter(({ look }) => !look).map(({ name }) => name);

const thousands = (value: number) => `${String(Math.round(value / 1000))}k`;

const axeCount = (result: TaskResult) =>
	result.shots.reduce((sum, shot) => sum + shot.axe.reduce((nodes, item) => nodes + item.nodes, 0), 0);

const overflow = (result: TaskResult) => Math.max(0, ...result.shots.map((shot) => shot.overflow));

const columns: [string, (result: TaskResult) => string][] = [
	["Run", (result) => `${result.label} / ${result.task}`],
	["Turns", (result) => String(result.agent.turns)],
	["Input tokens", (result) => thousands(result.agent.inputTokens)],
	["Uncached", (result) => thousands(result.agent.uncachedInputTokens)],
	["Output", (result) => thousands(result.agent.outputTokens)],
	["Cost", (result) => `$${result.agent.costUsd.toFixed(2)}`],
	["Build", (result) => (result.build.ok ? "pass" : `fail (${String(result.build.typeErrors)} TS)`)],
	["Axe nodes", (result) => String(axeCount(result))],
	["Overflow px", (result) => String(overflow(result))],
	["BAUI share", (result) => result.source.bauiShare.toFixed(2)],
	["Components", (result) => String(result.source.bauiComponents.length)],
	["CSS lines", (result) => String(result.source.cssLines)],
	["Inline styles", (result) => String(result.source.inlineStyles)],
	["Colors", (result) => String(result.source.colorLiterals)],
	["To fix", (result) => (result.check === undefined ? "–" : result.check.join(", ") || "none")],
	["Rubric /35", (result) => (result.judge === undefined ? "–" : String(result.judge.total))],
];

// One Markdown row per run so baseline and kit results can sit in a PR body.
export const table = (results: readonly TaskResult[]) => {
	const head = `| ${columns.map(([name]) => name).join(" | ")} |`;
	const rule = `| ${columns.map(() => "---").join(" | ")} |`;
	const rows = results.map((result) => `| ${columns.map(([, cell]) => cell(result)).join(" | ")} |`);
	return [head, rule, ...rows].join("\n");
};
