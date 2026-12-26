import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

import { replaceTscAliasPaths } from "tsc-alias";

import { shippedCSS } from "./package/css.ts";

const require = createRequire(import.meta.url);
rmSync("dist", { recursive: true, force: true });
const compile = (...options: readonly string[]) => {
	execFileSync(process.execPath, [require.resolve("typescript/bin/tsc"), "-p", "tsconfig.build.json", ...options], {
		stdio: "inherit",
	});
};
// Editors read the docs from the declarations. A second copy in the JavaScript would only make the package larger.
compile("--emitDeclarationOnly");
compile("--declaration", "false", "--removeComments");
// Node ESM needs explicit files in both the runtime and the declaration graph.
await replaceTscAliasPaths({
	configFile: "tsconfig.build.json",
	resolveFullPaths: true,
	resolvePackageSubpaths: false,
});

writeFileSync("dist/styles.css", shippedCSS());
writeFileSync("dist/styles.d.css.ts", "export {};\n");
await Promise.all([import("baui"), import("baui/editor")]);
