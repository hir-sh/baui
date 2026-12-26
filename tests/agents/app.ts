import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterAll } from "vitest";

const cwd = mkdtempSync(join(tmpdir(), "project-test-"));
afterAll(() => {
	rmSync(cwd, { recursive: true, force: true });
});

/** The name of the package in the apps of these tests. */
export const library = "@acme/baui.core";

/** An app with these files, to run the check on. */
export const project = (name: string, files: Record<string, string>) => {
	for (const [path, source] of Object.entries(files)) {
		mkdirSync(dirname(join(cwd, name, path)), { recursive: true });
		writeFileSync(join(cwd, name, path), source);
	}
	return join(cwd, name);
};
