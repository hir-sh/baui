import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const criteria = ["hierarchy", "spacing", "density", "color", "components", "phone"] as const;

const schema = {
	type: "object",
	properties: Object.fromEntries(
		criteria.map((name) => [
			name,
			{
				type: "object",
				properties: { score: { type: "integer", minimum: 1, maximum: 5 }, evidence: { type: "string" } },
				required: ["score", "evidence"],
			},
		]),
	),
	required: [...criteria],
};

type Scores = Record<(typeof criteria)[number], { score: number; evidence: string }>;

const isScores = (value: unknown): value is Scores =>
	typeof value === "object" &&
	value !== null &&
	criteria.every((name) => {
		const entry: unknown = Reflect.get(value, name);
		return typeof entry === "object" && entry !== null && typeof Reflect.get(entry, "score") === "number";
	});

const total = (scores: Scores) => criteria.reduce((sum, name) => sum + scores[name].score, 0);

// Ask a fixed model to score the captures with the written rubric. It can only read files.
export const judge = (model: string, references: readonly string[], shots: readonly string[]) => {
	const rubric = readFileSync(resolve("tools/agents/rubric.md"), "utf8");
	const prompt = [
		rubric,
		"Read these reference images first:",
		...references.map((name) => `- ${resolve("ref", name)}`),
		"Then read the generated screen:",
		...shots.map((path) => `- ${resolve(path)}`),
		"Score the generated screen. Return only the structured result.",
	].join("\n");
	const run = spawnSync(
		"claude",
		[
			"-p",
			prompt,
			"--model",
			model,
			"--output-format",
			"json",
			"--no-session-persistence",
			"--setting-sources",
			"project,local",
			"--strict-mcp-config",
			"--tools",
			"Read",
			"--allowedTools",
			"Read",
			"--add-dir",
			resolve("ref"),
			...shots.map((path) => ["--add-dir", resolve(join(path, ".."))]).flat(),
			"--json-schema",
			JSON.stringify(schema),
		],
		{ encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 10 * 60 * 1000 },
	);
	const output: unknown = JSON.parse(run.stdout);
	const structured: unknown =
		typeof output === "object" && output !== null ? Reflect.get(output, "structured_output") : undefined;
	if (!isScores(structured)) {
		throw new Error(`Judge returned no scores: ${run.stdout.slice(0, 500)}`);
	}
	return { scores: structured, total: total(structured) };
};
