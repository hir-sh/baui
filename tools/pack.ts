import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, cpSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import attw from "@arethetypeswrong/cli/package.json" with { type: "json" };
import { publint } from "publint";
import { formatMessage } from "publint/utils";

import { syncReadme } from "./docs/readme.ts";
import { updateApi } from "./package/api.ts";
import { checkConsumer } from "./package/consumer.ts";
import { checkThemes } from "./package/lightning.ts";
import { packageManifest } from "./package/release.ts";
import { enforceSize, measure } from "./package/size.ts";

const output = "reports/package";

// The agent kit imports "baui" and "baui/editor" through path aliases. The package names itself instead.
const stageKit = (stage: string, name: string) => {
	cpSync("kit", stage, { recursive: true });
	for (const file of globSync("**/*.{md,tsx,txt}", { cwd: "kit" })) {
		const path = join(stage, file);
		writeFileSync(
			path,
			readFileSync(path, "utf8")
				.replaceAll(/from "baui(?=["/])/gu, `from "${name}`)
				.replaceAll("@hir-sh/baui", name),
		);
	}
	const index = execFileSync(process.execPath, [join(stage, "tools/catalog/cli.js"), "index"], { encoding: "utf8" });
	writeFileSync(join(stage, "skills/baui/references/components.md"), index);
};

const pack = (root: string, pkg: ReturnType<typeof packageManifest>) => {
	const stage = join(root, "stage");
	cpSync("dist", join(stage, "dist"), { recursive: true });
	copyFileSync("api/catalog.json", join(stage, "catalog.json"));
	copyFileSync("LICENSE", join(stage, "LICENSE"));
	cpSync("tools/catalog", join(stage, "tools/catalog"), {
		recursive: true,
		filter: (path) => !path.endsWith(".d.ts"),
	});
	writeFileSync(join(stage, "package.json"), JSON.stringify(pkg, null, 2));
	stageKit(stage, pkg.name);
	const name = execFileSync("npm", ["pack", "--ignore-scripts", "--silent"], {
		cwd: stage,
		encoding: "utf8",
	}).trim();
	return join(stage, name);
};

const lint = async (archive: string) => {
	const tarball = Uint8Array.from(readFileSync(archive)).buffer;
	const { messages, pkg } = await publint({ pack: { tarball }, level: "warning", strict: true });
	if (messages.length > 0) {
		throw new Error(messages.map((message) => formatMessage(message, pkg)).join("\n"));
	}
	const cli = fileURLToPath(import.meta.resolve("@arethetypeswrong/cli/package.json"));
	const report = spawnSync(
		process.execPath,
		[
			join(dirname(cli), attw.bin.attw),
			archive,
			"--profile",
			"esm-only",
			"--no-definitely-typed",
			"--format",
			"json",
			"--exclude-entrypoints",
			"./catalog.json",
		],
		{ stdio: ["ignore", "pipe", "inherit"], maxBuffer: 16 * 1024 * 1024 },
	);
	if (report.error) {
		throw report.error;
	}
	const path = join(output, "attw.json");
	writeFileSync(path, report.stdout);
	if (report.status !== 0) {
		throw new Error(`Type resolution failed. See ${path}`);
	}
};

rmSync(output, { force: true, recursive: true });
mkdirSync(output, { recursive: true });
const root = mkdtempSync(join(tmpdir(), "baui-"));
try {
	const pkg = packageManifest();
	if (process.argv.includes("--update-api")) {
		updateApi();
		// The README lists every component with its catalog description, so refresh it with the catalog.
		await syncReadme("write");
	}
	const archive = pack(root, pkg);
	await lint(archive);
	const cwd = join(root, "consumer");
	checkConsumer(cwd, pkg, archive);
	await checkThemes(readFileSync(join(cwd, "node_modules", pkg.name, "dist/styles.css"), "utf8"));
	const sizes = await measure(cwd, pkg.name, archive);
	writeFileSync(join(output, "size.json"), JSON.stringify(sizes, null, 2));
	enforceSize(sizes);
	const target = join(output, basename(archive));
	copyFileSync(archive, target);
	process.stdout.write(`Verified ${target} at ${pkg.gitHead}\n`);
} finally {
	rmSync(root, { recursive: true, force: true });
}
