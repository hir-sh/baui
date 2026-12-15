import { spawn } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripVTControlCharacters } from "node:util";

import { revision } from "./inputs.ts";
import { alive, describe, directory, latest, type Reading, save, type Scope } from "./state.ts";

export type Command = [string, ...string[]];

export const lock = (name: string) => {
	mkdirSync(directory, { recursive: true });
	const path = `${directory}/${name}.lock`;
	try {
		writeFileSync(path, String(process.pid), { flag: "wx" });
	} catch (error) {
		const pid = Number(readFileSync(path, "utf8"));
		if (!pid || alive(pid)) {
			throw new Error(`${name} already running. See pnpm run sensors:status`, { cause: error });
		}
		rmSync(path);
		writeFileSync(path, String(process.pid), { flag: "wx" });
	}
	return () => {
		rmSync(path, { force: true });
	};
};

const execute = (command: Command, log: string) => {
	const [program, ...args] = command;
	const label = command.join(" ");
	appendFileSync(log, `\n$ ${label}\n`);
	return new Promise<void>((resolve, reject) => {
		const child = spawn(program, args, { stdio: ["ignore", "pipe", "pipe"] });
		const capture = (data: Buffer) => {
			appendFileSync(log, data);
		};
		child.stdout.on("data", capture);
		child.stderr.on("data", capture);
		child.on("error", reject);
		child.on("close", (code) => {
			if (code === 0) {
				resolve();
			} else {
				reject(new Error(`Failed: ${label}`));
			}
		});
	});
};

const recordFailure = (record: Reading, reason: unknown, previous?: Reading) => {
	const log = stripVTControlCharacters(readFileSync(record.log, "utf8"));
	const lines = log.split("\n").filter((line) => line.trim() !== "");
	const important = lines.filter((line) =>
		/error|failed|missing|expected|received|survived|\.[jt]sx?:\d+|\.css:\d+/iu.test(line),
	);
	const sample = important.length ? important.slice(-12) : lines.slice(-12);
	record.status = "failed";
	const message = String(reason).slice(0, 280);
	record.detail = `${message}\n${sample.join("\n").slice(-2000)}`;
	const same = previous?.detail === record.detail;
	record.attempts = same ? (previous.attempts ?? 1) + 1 : 1;
};

const check = async (command: Command, record: Reading) => {
	try {
		await execute(command, record.log);
	} catch (error) {
		if (command[0] !== "vitest" || command[1] !== "related") {
			throw error;
		}
		const output = readFileSync(record.log, "utf8");
		if (!output.includes("No affected test files found, exiting with code 1")) {
			throw error;
		}
		record.steps.push("vitest run (all)");
		await execute(["vitest", "run", "--reporter=minimal"], record.log);
	}
};

const runStage = async (commands: Command[], record: Reading) => {
	save(record);
	if (record.scope === "verify") {
		process.stdout.write(`Running: ${commands.map((c) => c.join(" ")).join(", ")}\n`);
	}
	const results = await Promise.allSettled(commands.map((line) => check(line, record)));
	const failed = results.find((r) => r.status === "rejected");
	if (failed !== undefined) {
		throw failed.reason;
	}
};

const complete = async (record: Reading, stages: Command[][]) => {
	for (const stage of stages) {
		await runStage(stage, record);
		if (record.input !== revision()) {
			return "stale";
		}
	}
	return "passed";
};

const measure = async (scope: Scope, stages: Command[][]) => {
	const started = Date.now();
	const record: Reading = {
		scope,
		started,
		pid: process.pid,
		input: revision(),
		status: "running",
		steps: stages.flat().map((line) => line.join(" ")),
		log: `${directory}/${scope}.log`,
	};
	const previous = latest(scope);
	writeFileSync(record.log, "");
	const deep = scope === "verify";
	if (deep) {
		record.installed = revision(true);
	}
	try {
		record.status = await complete(record, stages);
	} catch (error) {
		recordFailure(record, error, previous);
	}
	if (record.input !== revision() || (deep && record.installed !== revision(true))) {
		record.status = "stale";
	}
	record.duration = Date.now() - started;
	save(record);
	appendFileSync(`${directory}/history.jsonl`, `${JSON.stringify(record)}\n`);
	process.stdout.write(`${describe(record)}\n`);
	return record.status === "passed";
};

export const run = async (scope: Scope, stages: Command[][]) => {
	if (!stages.length || stages.some((stage) => !stage.length)) {
		throw new Error("No checks selected");
	}
	const group = ["component", "incremental", "verify"].includes(scope) ? "integration" : scope;
	const release = lock(group);
	try {
		if (scope === "verify") {
			rmSync("reports/unit.json", { force: true });
			rmSync("reports/browser/summary.json", { force: true });
		}
		if (scope === "verify" || scope === "incremental") {
			rmSync("reports/mutation/mutation.json", { force: true });
		}
		return await measure(scope, stages);
	} finally {
		release();
	}
};
