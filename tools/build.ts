import { execFileSync } from "node:child_process";
import { copyFileSync, globSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
rmSync("dist", { recursive: true, force: true });
execFileSync(process.execPath, [require.resolve("typescript/bin/tsc"), "-p", "tsconfig.build.json"], {
	stdio: "inherit",
});

for (const path of globSync("**/*.css", { cwd: "src" })) {
	const output = join("dist", path);
	mkdirSync(dirname(output), { recursive: true });
	copyFileSync(join("src", path), output);
}

await import("agentic-ui");
