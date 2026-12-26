// @vitest-environment node
import { expect, it } from "vitest";

import { addedDependencies, analyzeSource } from "../../tools/agents/metrics.ts";
import { isTaskResult, rulesToFix, table, type TaskResult } from "../../tools/agents/report.ts";
import { agentArguments, summarizeTranscript } from "../../tools/agents/transcript.ts";

const app = `import "@hir-sh/baui/styles.css";
import { Panel, type PanelProps, Heading  as  Title } from "@hir-sh/baui";
import  *  as  Ui  from  "@local/baui";
import { Card } from "other-kit";
export const App = () => (
	<Panel aria-label="Sales">
		<Title>Sales</Title>
		<Ui.Badge tone="success">Paid</Ui.Badge>
		<Ui.Missing />
		<Card />
		<Other.Card />
		<div style={{ color: "#ff0000" }}>
			<span className="note">rgb(0 0 0)</span>
			<section />
			<p />
		</div>
	</Panel>
);
`;

it("counts library elements, plain HTML, inline styles and color literals", () => {
	const css = "/* brand #123456 */\n@import 'x.css';\n  @import 'y.css';\n.note {\n\tcolor: hsl(0 0% 0%);\n}\n\t\n\n";
	const files = {
		"src/App.tsx": app,
		"src/app.css": css,
		"src/readme.md": "<div>",
		"src/data.json": "<div>",
		"src/rows.ts": "export const rows = [];\n",
	};
	expect(analyzeSource(files, ["Panel", "Heading", "Badge"])).toEqual({
		bauiComponents: ["Badge", "Heading", "Panel"],
		bauiElements: 3,
		htmlElements: 4,
		divsAndSpans: 2,
		bauiShare: 0.43,
		inlineStyles: 1,
		classNames: 1,
		cssLines: 3,
		colorLiterals: 4,
		sourceLines: 30,
	});
});

it("reports an empty app without dividing by zero", () => {
	expect(analyzeSource({}, ["Panel"])).toMatchObject({ bauiShare: 0, bauiElements: 0, sourceLines: 0 });
	expect(analyzeSource({ "src/a.ts": "export const x = 1;" }, []).bauiShare).toBe(0);
	expect(analyzeSource({ "src/a.tsx": "<b>x</b>" }, []).bauiShare).toBe(0);
});

it("rounds the share to two decimals", () => {
	const source = 'import { A } from "@hir-sh/baui";\nconst x = <A><p /><p /></A>;';
	expect(analyzeSource({ "src/a.tsx": source }, ["A"]).bauiShare).toBe(0.33);
	expect(analyzeSource({ "src/a.tsx": source.replace("<p /><p />", "<p />") }, ["A"]).bauiShare).toBe(0.5);
});

it("lists dependencies an agent added beyond the starter app and the library", () => {
	expect(addedDependencies(["react", "zod", "@hir-sh/baui", "@local/baui", "clsx"], ["react"])).toEqual([
		"clsx",
		"zod",
	]);
});

const event = (value: object) => JSON.stringify(value);

it("summarizes cost, tokens, turns and tool calls from a stream-json transcript", () => {
	const long = "x".repeat(200);
	const transcript = [
		"not json",
		event({ type: "system" }),
		event({
			type: "assistant",
			message: {
				content: [
					{ type: "text", text: "Looking" },
					JSON.parse('{"type":"tool_use","name":"Read","input":{"file_path":"/app/src/App.tsx"}}'),
					{ type: "tool_use", name: "Bash", input: { command: "npm run build" } },
				],
			},
		}),
		event({ type: "assistant", message: { content: "plain" } }),
		event({ type: "user", message: { content: [{ type: "tool_use", name: "Echo" }] } }),
		event({
			type: "assistant",
			message: { content: [{ type: "tool_use", name: "Skill", input: { skill: "baui" } }] },
		}),
		event({
			type: "assistant",
			message: { content: [{ type: "tool_use", name: "Bash", input: { command: long } }] },
		}),
		event({
			type: "assistant",
			message: {
				content: [{ type: "tool_use", name: "Read", input: { pattern: ["a", "b"] } }, { type: "tool_use" }],
			},
		}),
		// Claude Code's result event uses snake case.
		'{"type":"result","subtype":"success","num_turns":7,"total_cost_usd":0.25,"duration_ms":1200,' +
			'"usage":{"input_tokens":10,"cache_creation_input_tokens":200,"cache_read_input_tokens":3000,"output_tokens":400}}',
		event({ type: "system", subtype: "after" }),
	].join("\n");
	expect(summarizeTranscript(transcript)).toEqual({
		finished: true,
		stop: "success",
		turns: 7,
		costUsd: 0.25,
		durationMs: 1200,
		inputTokens: 3210,
		uncachedInputTokens: 210,
		outputTokens: 400,
		toolCalls: 6,
		tools: { Read: 2, Bash: 2, Skill: 1, unknown: 1 },
		trace: [
			"Read /app/src/App.tsx",
			"Bash npm run build",
			"Skill baui",
			`Bash ${"x".repeat(160)}`,
			'Read ["a","b"]',
			"unknown ",
		],
	});
});

it("marks a transcript without a result or with an error as unfinished", () => {
	const again = `{"type":"result","subtype":"success","num_turns":2,"total_cost_usd":0.5,"duration_ms":100,"usage":{"input_tokens":4,"cache_creation_input_tokens":3,"cache_read_input_tokens":2,"output_tokens":1}}`;
	expect(summarizeTranscript(`${again}\n${again}`)).toMatchObject({
		finished: true,
		turns: 4,
		costUsd: 0.5,
		durationMs: 200,
		inputTokens: 18,
		uncachedInputTokens: 14,
		outputTokens: 2,
	});
	expect(summarizeTranscript("")).toMatchObject({ finished: false, stop: "missing", turns: 0, inputTokens: 0 });
	const failed = '{"type":"result","subtype":"error_max_budget_usd","is_error":true,"usage":"none"}';
	expect(summarizeTranscript(failed)).toMatchObject({
		finished: false,
		stop: "error_max_budget_usd",
		outputTokens: 0,
	});
	expect(summarizeTranscript(event({ type: "result", subtype: 3 })).stop).toBe("missing");
});

it("keeps only the app's own settings and denies anything outside the allowed tools", () => {
	const args = agentArguments(
		{ model: "m", budgetUsd: 2, tools: ["Read", "Bash"], allowedTools: ["Read", "Bash(npm *)"] },
		"Build",
		"/out/mcp.json",
	);
	expect(args).toEqual([
		"-p",
		"Build",
		"--model",
		"m",
		"--output-format",
		"stream-json",
		"--verbose",
		"--no-session-persistence",
		"--setting-sources",
		"project,local",
		"--strict-mcp-config",
		"--mcp-config",
		"/out/mcp.json",
		"--permission-mode",
		"acceptEdits",
		"--permission-prompts",
		"none",
		"--max-budget-usd",
		"2",
		"--tools",
		"Read,Bash",
		"--allowedTools",
		"Read",
		"Bash(npm *)",
	]);
});

const result = (overrides: Partial<TaskResult> = {}): TaskResult => ({
	label: "kit",
	task: "orders",
	agent: {
		...summarizeTranscript(""),
		turns: 9,
		inputTokens: 167_499,
		uncachedInputTokens: 31_500,
		outputTokens: 8400,
	},
	build: { ok: true, bundled: true, typeErrors: 0, errors: [] },
	shots: [
		{ viewport: "desktop", overflow: -1, errors: [], axe: [{ id: "region", nodes: 2 }] },
		{
			viewport: "phone",
			overflow: 3,
			errors: [],
			axe: [
				{ id: "a", nodes: 1 },
				{ id: "b", nodes: 4 },
			],
		},
	],
	source: analyzeSource({}, []),
	addedDependencies: [],
	...overrides,
});

it("renders one Markdown row per run", () => {
	const rows = table([
		result(),
		result({
			build: { ok: false, bundled: true, typeErrors: 2, errors: [] },
			shots: [],
			check: ["no-font", "no-variant"],
			judge: { total: 24, scores: {} },
		}),
		result({ check: [] }),
	]).split("\n");
	expect(rows[0]).toBe(
		"| Run | Turns | Input tokens | Uncached | Output | Cost | Build | Axe nodes | Overflow px | BAUI share | Components | CSS lines | Inline styles | Colors | To fix | Rubric /35 |",
	);
	expect(rows[1]).toMatch(/^\| --- \|( --- \|)+$/u);
	expect(rows[2]).toBe(
		"| kit / orders | 9 | 167k | 32k | 8k | $0.00 | pass | 7 | 3 | 0.00 | 0 | 0 | 0 | 0 | – | – |",
	);
	expect(rows[3]).toBe(
		"| kit / orders | 9 | 167k | 32k | 8k | $0.00 | fail (2 TS) | 0 | 0 | 0.00 | 0 | 0 | 0 | 0 | no-font, no-variant | 24 |",
	);
	expect(rows[4]).toContain("| 0 | none | – |");
	expect(rows).toHaveLength(5);
});

it("leaves out the rules that only ask to look again", () => {
	const found = { "no-font": false, "two-titles": true };
	expect(rulesToFix(Object.entries(found).map(([name, look]) => ({ look, name })))).toEqual(["no-font"]);
});

it("recognizes stored results", () => {
	expect(isTaskResult(result())).toBe(true);
	expect(isTaskResult({ ...result(), source: "x" })).toBe(false);
	expect(isTaskResult(null)).toBe(false);
	expect(isTaskResult("result")).toBe(false);
});
