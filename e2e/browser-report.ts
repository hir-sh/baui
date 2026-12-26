import { mkdir, writeFile } from "node:fs/promises";
import { relative, sep } from "node:path";
import { parseArgs } from "node:util";

import type { FullConfig, FullResult, Reporter, Suite, TestCase } from "@playwright/test/reporter";

import { shard } from "../tools/ci/shard.ts";
import { required } from "./required.ts";

const profiles = ["narrow", "phone", "phone-dark", "tablet", "laptop", "desktop", "contrast"];

const environment = "e2e/environment.spec.ts";

const isFocused = (argv: string[]) => {
	const selector =
		/^(?:-g|-G|--(?:project|grep|grep-invert|last-failed|only-changed|test-list|test-list-invert|shard)(?:=|$))/u;
	const args = argv.slice(3);
	if (args.some((arg) => selector.test(arg))) {
		return true;
	}
	// File filters are positional regexes, including bare names and line numbers.
	const { positionals } = parseArgs({
		args,
		strict: false,
		options: {
			workers: { type: "string", short: "j" },
			config: { type: "string", short: "c" },
			timeout: { type: "string" },
			"global-timeout": { type: "string" },
			"max-failures": { type: "string" },
			"repeat-each": { type: "string" },
			retries: { type: "string" },
			output: { type: "string" },
			trace: { type: "string" },
		},
	});
	return positionals.length > 0;
};

const caseName = (test: TestCase) => test.titlePath().slice(2).join(" > ").split(sep).join("/");

const missingCases = (config: FullConfig, tests: TestCase[]) => {
	// Without a shard this is every spec file, and each file belongs to exactly one shard.
	const part = (spec: string) =>
		shard(["e2e/**/*.spec.ts", "src/components/*/*/*.spec.ts"], spec, { cwd: config.rootDir });
	const specs = part(process.env["BROWSER_SHARD"] ?? "1/1").map((path) => path.split(sep).join("/"));
	const cases = new Set(tests.map(caseName));
	// Another shard has the required cases only if their file exists.
	if (specs.includes(environment) || !part("1/1").includes(environment)) {
		for (const title of Object.values(required)) {
			cases.add(`${environment} > ${title}`);
		}
	}
	return profiles.flatMap((profile) => {
		const selected = tests.filter((test) => test.parent.project()?.name === profile);
		const present = new Set(selected.map(caseName));
		for (const test of selected) {
			present.add(relative(config.rootDir, test.location.file).split(sep).join("/"));
		}
		return [...specs, ...cases].filter((name) => !present.has(name)).map((name) => `[${profile}] missing ${name}`);
	});
};

const passed = (test: TestCase) =>
	test.expectedStatus === "passed" &&
	test.results.length > 0 &&
	test.results.every((result) => result.status === "passed");

const fullMatrix = (config: FullConfig, tests: TestCase[]) => {
	const failures = missingCases(config, tests);
	if (config.updateSnapshots !== "none") {
		failures.push("Snapshot updates enabled");
	}
	if (isFocused(config.argv)) {
		failures.push("Full verification cannot use test filters");
	}
	return failures;
};

const problems = (config: FullConfig, tests: TestCase[], full: boolean) => {
	const failures = full ? fullMatrix(config, tests) : [];
	if (tests.length === 0) {
		failures.push("No tests discovered");
	}
	if (config.filteredProjects.some((project) => project.ignoreSnapshots)) {
		failures.push("Snapshot comparisons disabled");
	}
	for (const test of tests.filter((item) => !passed(item))) {
		const results = test.results.map((result) => result.status);
		failures.push(`${test.titlePath().join(" ")}: ${results.join(", ") || "no result"}`);
	}
	return failures;
};

export default class BrowserReport implements Reporter {
	private config?: FullConfig;
	private tests: TestCase[] = [];

	onBegin(config: FullConfig, suite: Suite) {
		this.config = config;
		this.tests = suite.allTests();
	}

	async onEnd(result: FullResult): Promise<Pick<FullResult, "status">> {
		try {
			const config = this.config;
			if (!config) {
				throw new Error("Missing browser suite");
			}
			const strict = process.env["BROWSER_REQUIRE_FULL"] === "1";
			if (!strict && config.argv.includes("--list")) {
				return { status: result.status };
			}
			const full = strict || !isFocused(config.argv);
			const failures = problems(config, this.tests, full);
			const status = failures.length > 0 ? "failed" : result.status;
			const summary = { full, status, tests: this.tests.length, failures };
			await mkdir("reports/browser", { recursive: true });
			await writeFile("reports/browser/summary.json", JSON.stringify(summary, null, 2));
			if (failures.length > 0) {
				process.stderr.write(`Browser checks failed:\n${failures.join("\n")}\n`);
			}
			return { status };
		} catch (error) {
			process.stderr.write(`Browser report failed: ${String(error)}\n`);
			return { status: "failed" };
		}
	}
}
