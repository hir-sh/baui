import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";

import { revision } from "./inputs.ts";

export const directory = "reports/sensors";
export type Scope = "watch" | "check" | "test" | "component" | "incremental" | "verify";
export interface Reading {
	scope: Scope;
	pid: number;
	input: string;
	started: number;
	status: "running" | "passed" | "failed" | "stale" | "interrupted";
	steps: string[];
	log: string;
	detail?: string;
	attempts?: number;
	duration?: number;
	installed?: string;
}

export const save = (reading: Reading) => {
	mkdirSync(directory, { recursive: true });
	const target = `${directory}/${reading.scope}.json`;
	const tmp = `${target}.${String(process.pid)}.tmp`;
	writeFileSync(tmp, JSON.stringify(reading));
	renameSync(tmp, target);
};

export const alive = (pid: number) => {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
};

const valid = (value: unknown): value is Reading =>
	typeof value === "object" &&
	value !== null &&
	"steps" in value &&
	Array.isArray(value.steps) &&
	"input" in value &&
	typeof value.input === "string" &&
	"status" in value;

const stale = (record: Reading, current: string) => {
	if (record.input !== current) {
		return true;
	}
	return record.scope === "verify" && record.status === "passed" && record.installed !== revision(true);
};

export const latest = (scope: Scope) => {
	const path = `${directory}/${scope}.json`;
	if (!existsSync(path)) {
		return;
	}
	const record: unknown = JSON.parse(readFileSync(path, "utf8"));
	if (!valid(record) || record.scope !== scope) {
		throw new Error(`Invalid sensor report: ${path}`);
	}
	return record;
};

const load = (scope: Scope, current: string) => {
	const record = latest(scope);
	if (!record) {
		return;
	}
	if (stale(record, current)) {
		record.status = "stale";
	} else if (record.status === "running" && !alive(record.pid)) {
		record.status = "interrupted";
	}
	return record;
};

export const describe = (record: Reading) => {
	const { detail, duration, input, log, scope, status, steps } = record;
	const time = duration === undefined ? "" : ` ${String(duration)}ms`;
	const summary = `${scope}: ${status} ${input.slice(0, 10)}${time} [${steps.map((s) => s.split(" ").slice(0, 3).join(" ")).join(", ")}]`;
	if (status === "stale") {
		return `${summary} (inputs changed, rerun; ${log})`;
	}
	if (status !== "failed") {
		return summary;
	}
	const repeat =
		(record.attempts ?? 0) >= 3 ? "\nRepeated failure. Stop and check the evidence before another repair." : "";
	return `${summary}\n${detail ?? ""}\nLog: ${log}${repeat}`;
};

const superseded = (reading: Reading, proof?: Reading) => {
	if (!proof || reading === proof) {
		return false;
	}
	if (reading.status === "interrupted") {
		return reading.started < proof.started;
	}
	if (reading.duration === undefined) {
		return false;
	}
	return reading.started + reading.duration <= proof.started;
};

export const readiness = () => {
	const input = revision();
	const scopes = ["watch", "test", "check", "component", "incremental", "verify"] as const;
	const readings = scopes.map((scope) => load(scope, input)).filter((r) => r !== undefined);
	const proof = readings.find((r) => r.scope === "verify" && r.status === "passed");
	const current = readings.filter((r) => r.status !== "stale" && !superseded(r, proof));
	if (current.some((r) => r.status === "failed" || r.status === "interrupted")) {
		return { readings, code: 1 };
	}
	if (!proof || current.some((r) => r.status === "running")) {
		return { readings, code: 2 };
	}
	return { readings: current, code: 0 };
};
