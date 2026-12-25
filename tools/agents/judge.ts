import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";

const criteria = ["hierarchy", "spacing", "variety", "color", "subject", "usefulness", "phone"] as const;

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
const score = (model: string, references: readonly string[], folder: string, copies: readonly string[]) => {
	const rubric = readFileSync(resolve("tools/agents/rubric.md"), "utf8");
	const prompt = [
		rubric,
		"Read these reference images first:",
		...references.map((name) => `- ${resolve("docs/images", name)}`),
		"Then read the generated screen:",
		...copies.map((path) => `- ${path}`),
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
			resolve("docs/images"),
			"--add-dir",
			folder,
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

// The folder of a capture names its run, such as "before". The judge gets copies that do not give it away.
export const judge = (model: string, references: readonly string[], shots: readonly string[]) => {
	const folder = mkdtempSync(join(tmpdir(), "screen-"));
	try {
		const copies = shots.map((shot) => {
			const copy = join(folder, basename(shot));
			copyFileSync(shot, copy);
			return copy;
		});
		return score(model, references, folder, copies);
	} finally {
		rmSync(folder, { force: true, recursive: true });
	}
};
