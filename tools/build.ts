import { execFileSync } from "node:child_process";
import { copyFileSync, globSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

import { replaceTscAliasPaths } from "tsc-alias";

import { imports } from "./styles.ts";

const require = createRequire(import.meta.url);
rmSync("dist", { recursive: true, force: true });
execFileSync(process.execPath, [require.resolve("typescript/bin/tsc"), "-p", "tsconfig.build.json"], {
	stdio: "inherit",
});
// Node ESM needs explicit files in both the runtime and the declaration graph.
await replaceTscAliasPaths({
	configFile: "tsconfig.build.json",
	resolveFullPaths: true,
	resolvePackageSubpaths: false,
});

for (const path of globSync("**/*.css", { cwd: "src" })) {
	const output = join("dist", path);
	mkdirSync(dirname(output), { recursive: true });
	copyFileSync(join("src", path), output);
}

writeFileSync("dist/styles.css", `${imports}\n`);
writeFileSync("dist/styles.d.css.ts", "export {};\n");
await import("agentic-ui");
