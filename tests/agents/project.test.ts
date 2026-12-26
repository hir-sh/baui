// @vitest-environment node
import { spawnSync } from "node:child_process";
import { cpSync, globSync, symlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";

import { expect, it } from "vitest";

import { check, formatCheck } from "../../tools/catalog/check/index.js";
import { library, project } from "./app.ts";

const page = `import { Button as Action } from "${library}";
export const Page = () => (
	<main>
		<h2>Orders</h2>
		<Action>Save</Action>
	</main>
);
`;
const entry = `import "@fontsource-variable/dm-sans";
import "${library}/styles.css";
import * as ui from '${library}';
export const App = () => <ui.Theme lang="en"><ui.Button>Save</ui.Button></ui.Theme>;
`;

it("finds nothing to fix in the recipes and the examples", () => {
	const { count, found } = check("baui", resolve("kit"), ["skills", "examples"]);
	expect(count).toBe(globSync("kit/**/*.tsx").length);
	expect(found).toEqual([]);
});

it("reads the pages of a project and leaves out tests, stories, builds and other libraries", () => {
	const root = project("whole", {
		"src/main.tsx": entry,
		"src/pages/Page.jsx": page,
		"src/pages/Page.test.jsx": page,
		"src/pages/Page.stories.jsx": page,
		"src/dist/Page.jsx": page,
		"src/.cache/Page.jsx": page,
		"src/notes.md": page,
		"src/Other.tsx": page.replace(library, "@acme/bauiXcore"),
		"elsewhere/Page.jsx": page,
	});
	symlinkSync("gone.tsx", join(root, "src/Link.tsx"));
	const { count, found } = check(library, root);
	expect(count).toBe(2);
	expect(found.map(({ line, name, path }) => [path, line, name])).toEqual([
		["src/main.tsx", 4, "no-variant"],
		["src/main.tsx", 4, "idle-button"],
		["src/pages/Page.jsx", 4, "own-control"],
		["src/pages/Page.jsx", 5, "no-variant"],
		["src/pages/Page.jsx", 5, "idle-button"],
	]);
	expect(check(library, root, ["src/pages"]).count).toBe(1);
	expect(check(library, root, [join(root, "src/main.tsx")]).count).toBe(1);
});

it("says what the whole project is missing, but not when it reads only some files", () => {
	const root = project("bare", { "Page.tsx": page });
	const missing = check(library, root).found.slice(0, 3);
	expect(missing.map(({ look, name, path }) => [path, name, look])).toEqual([
		["The project", "no-styles", false],
		["The project", "no-font", false],
		["The project", "no-theme", false],
	]);
	expect(missing[0]?.say).toContain(`Import "${library}/styles.css"`);
	expect(missing[1]?.say).toContain("@fontsource-variable/dm-sans");
	expect(missing[2]?.say).toContain("Theme");
	expect(check(library, root, ["Page.tsx"]).found.map(({ name }) => name)).not.toContain("no-font");
	const next = project("next", {
		"app/layout.tsx": `import { DM_Sans } from "next/font/google";\nimport { Theme } from "${library}";\nexport default () => <Theme lang="en" />;\n`,
		"app/page.css": `@import "${library}/styles.css";\n`,
	});
	expect(check(library, next)).toEqual({ count: 1, found: [] });
	const folders = project("folders", {
		"app/layout.tsx": `import { Theme } from "${library}";\nexport default () => <Theme lang="en" />;\n`,
		"lib/fonts.ts": 'import { DM_Sans } from "next/font/google";\n',
		"styles/globals.css": `@import "${library}/styles.css";\n`,
	});
	expect(check(library, folders)).toEqual({ count: 1, found: [] });
	const branded = (style: string) => ({
		"app/layout.tsx": `import "${library}/styles.css";\nimport { Theme } from "${library}";\nexport default () => <Theme lang="en" style={{ ${style} }} />;\n`,
	});
	expect(check(library, project("own-font", branded('"--baui-body-font": "Inter"')))).toEqual({
		count: 1,
		found: [],
	});
	const colored = check(library, project("own-color", branded('"--baui-primary": "#2f6b4f"'))).found;
	expect(colored.map(({ name }) => name)).toEqual(["no-font"]);
});

it("finds the styles, the font and the Theme in every kind of file that can load them", () => {
	const styles = `import "${library}/styles.css";\n`;
	const theme = `import { Theme as  Look, Button   as Action } from "${library}";\n\n<Look lang="en"><Action /></Look>\n`;
	for (const kind of ["js", "ts", "jsx", "tsx"]) {
		const root = project(`kinds-${kind}`, {
			"index.html": '<link href="https://fonts.example/css2?family=DM+Sans" rel="stylesheet" />',
			[`src/main.${kind}`]: styles,
			"src/page.mdx": theme,
		});
		expect(check(library, root).found.map(({ name }) => name)).toEqual(["no-variant", "idle-button"]);
	}
});

it("reads folders whose names only start or end like a build, and no elements in a file without JSX", () => {
	const root = project("names", {
		"src/builder/Page.jsx": page,
		"src/checkout/Page.jsx": page,
		"src/next.config.ts": page,
	});
	const { count, found } = check(library, root, ["src"]);
	expect(count).toBe(3);
	expect(new Set(found.map(({ path }) => path))).toEqual(new Set(["src/builder/Page.jsx", "src/checkout/Page.jsx"]));
});

it("prints what to fix, then what to look at again, with the line and the name of each rule", () => {
	const place = { path: "src/Page.tsx", say: "Do this." };
	const fix = { ...place, name: "no-variant", look: false, line: 4 };
	const look = { ...place, name: "many-alerts", look: true, line: 9 };
	const missing = { name: "no-font", look: false, path: "The project", say: "Install it." };
	const end =
		"This reads the code and does not see the page. Go through the review list too, and look at 1440 and 390 px if you can.\n";
	expect(formatCheck({ count: 2, found: [missing, fix, { ...fix, line: 7 }, look] }, library)).toBe(
		`Fix:
The project
    Install it. (no-font)
src/Page.tsx
    4: Do this. (no-variant)
    7: Do this. (no-variant)

Look at these again. There may be a reason:
src/Page.tsx
    9: Do this. (many-alerts)

3 to fix in 2 files.
${end}`,
	);
	expect(formatCheck({ count: 1, found: [] }, library)).toBe(`Nothing to fix in 1 file.\n${end}`);
	expect(formatCheck({ count: 0, found: [] }, library)).toBe(
		`No file imports ${library}. Name the files or folders with your pages.\n`,
	);
});

it("fails as a command until everything is fixed, and passes with things to look at", () => {
	const installed = project("installed", {
		"package.json": JSON.stringify({
			name: library,
			version: "1.0.0",
			type: "module",
			exports: { "./catalog.json": "./catalog.json" },
		}),
		"catalog.json": JSON.stringify({ exports: [], definitions: [] }),
	});
	cpSync("tools/catalog", join(installed, "tools/catalog"), { recursive: true });
	const root = project("command", {
		"src/Bad.tsx": page,
		"src/Good.tsx": `import { Alert } from "${library}";\nexport const Page = () => <p><Alert /><Alert /></p>;\n`,
		"src/Plain.tsx": "export const Page = () => <p />;\n",
	});
	const run = (...paths: string[]) => {
		const { status, stderr, stdout } = spawnSync(
			process.execPath,
			[join(installed, "tools/catalog/cli.js"), "check", ...paths],
			{ cwd: root, encoding: "utf8" },
		);
		return [status, (stdout + stderr).split("\n")[0]];
	};
	expect(run()).toEqual([1, "Fix:"]);
	expect(run("src/Good.tsx")).toEqual([0, "Look at these again. There may be a reason:"]);
	expect(run("src/Good.tsx", "src/Bad.tsx")).toEqual([1, "Fix:"]);
	expect(run("src/Plain.tsx")).toEqual([1, `No file imports ${library}. Name the files or folders with your pages.`]);
	expect(run("src/Lost.tsx")).toEqual([1, 'No file or folder named "src/Lost.tsx".']);
});
