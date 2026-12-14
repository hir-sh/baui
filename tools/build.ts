import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

import { replaceTscAliasPaths } from "tsc-alias";

import { libraryCSS } from "./styles.ts";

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

writeFileSync("dist/styles.css", `${libraryCSS()}\n`);
writeFileSync("dist/styles.d.css.ts", "export {};\n");
await import("agentic-ui");
