import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";

import { check } from "../catalog/check/index.js";
import { runAgent } from "./agent.ts";
import { createApp, skeleton } from "./app.ts";
import { buildApp, inspectApp } from "./inspect.ts";
import { judge } from "./judge.ts";
import { addedDependencies, analyzeSource } from "./metrics.ts";
import { isTaskResult, rulesToFix, table, type TaskResult } from "./report.ts";
import config from "./tasks.json" with { type: "json" };

const { values } = parseArgs({
	options: {
		label: { type: "string" },
		tarball: { type: "string" },
		setup: { type: "string", multiple: true, default: [] },
		tasks: { type: "string", default: config.tasks.map((task) => task.id).join(",") },
		work: { type: "string", default: join(tmpdir(), "baui-agent-eval") },
		out: { type: "string", default: "reports/agents" },
		judge: { type: "boolean", default: false },
		"reuse-app": { type: "boolean", default: false },
		compare: { type: "string", multiple: true, default: [] },
	},
});

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

const sources = (app: string) =>
	Object.fromEntries(
		globSync("src/**/*.{ts,tsx,js,jsx,css}", { cwd: app }).map((path) => [
			path,
			readFileSync(join(app, path), "utf8"),
		]),
	);

const field = (value: unknown, key: string): unknown =>
	typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;

const catalogOf = (app: string) => globSync("node_modules/@*/baui/catalog.json", { cwd: app })[0];

const libraryOf = (app: string) =>
	relative("node_modules", dirname(catalogOf(app) ?? "node_modules/baui/catalog.json"));

const exportsOf = (app: string) => {
	const path = catalogOf(app);
	const entries = path === undefined ? [] : field(readJson(join(app, path)), "exports");
	return Array.isArray(entries) ? entries.map((entry: unknown) => String(field(entry, "name"))) : [];
};

const dependencyNames = (app: string) => {
	const manifest = readJson(join(app, "package.json"));
	return [field(manifest, "dependencies"), field(manifest, "devDependencies")].flatMap((group) =>
		typeof group === "object" && group !== null ? Object.keys(group) : [],
	);
};

const previousResult = (path: string) => {
	const result = existsSync(path) ? readJson(path) : undefined;
	return isTaskResult(result) ? result : undefined;
};

const runTask = async (task: (typeof config.tasks)[number], label: string, tarball: string) => {
	const app = join(values.work, label, task.id);
	const out = resolve(values.out, label, task.id);
	mkdirSync(out, { recursive: true });
	const previous = join(out, "summary.json");
	let agent = values["reuse-app"] ? previousResult(previous)?.agent : undefined;
	if (agent === undefined) {
		createApp(app, tarball, values.setup);
		agent = runAgent(app, out, config, task.prompt);
	}
	const build = buildApp(app);
	const shots = build.bundled ? await inspectApp(app, out) : [];
	const result: TaskResult = {
		label,
		task: task.id,
		agent,
		build,
		shots,
		source: analyzeSource(sources(app), exportsOf(app)),
		check: rulesToFix(check(libraryOf(app), app).found),
		addedDependencies: addedDependencies(dependencyNames(app), [
			...Object.keys(skeleton.dependencies),
			...Object.keys(skeleton.devDependencies),
		]),
	};
	if (values.judge && shots.length > 0) {
		result.judge = judge(
			config.judgeModel,
			task.reference,
			shots.map((shot) => shot.path),
		);
	}
	writeFileSync(previous, `${JSON.stringify(result, null, "\t")}\n`);
	return result;
};

const compare = (labels: string[]) => {
	const results = labels
		.flatMap((label) => globSync(`${label}/*/summary.json`, { cwd: values.out }))
		.map((path) => previousResult(join(values.out, path)))
		.filter((result) => result !== undefined);
	process.stdout.write(`${table(results)}\n`);
};

const main = async () => {
	if (values.compare.length > 0) {
		compare(values.compare);
		return;
	}
	const { label, tarball } = values;
	if (label === undefined || tarball === undefined) {
		throw new Error("Usage: node tools/agents/eval.ts --label NAME --tarball FILE [--setup CMD] [--judge]");
	}
	const wanted = values.tasks.split(",");
	const results = [];
	for (const task of config.tasks.filter((item) => wanted.includes(item.id))) {
		process.stdout.write(`Running ${label}/${task.id} in ${relative(process.cwd(), values.work)}\n`);
		results.push(await runTask(task, label, tarball));
	}
	process.stdout.write(`${table(results)}\n`);
};

await main();
