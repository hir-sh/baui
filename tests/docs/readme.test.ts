import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { componentList, readCatalog, syncReadme, withComponents } from "../../tools/docs/readme.ts";

// Names sort before grouping, so Alert opens feedback before Heading opens foundations, and Apple
// opens zeta before Bee opens beta. The list must still follow the reading order.
const barrel = [
	'export { default as Heading } from "@/components/foundations/Heading";',
	'export { default as Alert } from "@/components/feedback/Alert";',
	'export { default as Button, type ButtonProps } from "@/components/actions/Button";',
	'export { default as Anchor } from "@/components/actions/Anchor";',
	'export { default as Badge } from "@/components/data/Badge";',
	'export { default as Bee } from "@/components/beta/Bee";',
	'export { default as Apple } from "@/components/zeta/Apple";',
	'export { formatDate } from "@/shared/dates";',
].join("\n");

const catalog = {
	exports: [
		{ name: "Heading", description: "Page and panel titles." },
		{ name: "Alert", description: "Urgent news." },
		{ name: "Button", description: 'Say "save" or use a \\ path.' },
		{ name: "Anchor", description: "Navigation." },
		{ name: "Bee", description: "Buzz.", usage: { use: "A garden." } },
		{ name: "Apple", description: "Fruit." },
	],
};

const expected = [
	"7 components. Hover a name for its usage note, or open it for the source and stories.",
	"",
	'- **Foundations:** [Heading](src/components/foundations/Heading "Page and panel titles.")',
	'- **Actions:** [Anchor](src/components/actions/Anchor "Navigation."), [Button](src/components/actions/Button "Say \\"save\\" or use a \\\\ path.")',
	'- **Data display:** [Badge](src/components/data/Badge "")',
	'- **Feedback and overlays:** [Alert](src/components/feedback/Alert "Urgent news.")',
	'- **Beta:** [Bee](src/components/beta/Bee "A garden.")',
	'- **Zeta:** [Apple](src/components/zeta/Apple "Fruit.")',
].join("\n");

const root = mkdtempSync(join(tmpdir(), "baui-readme-"));
afterAll(() => {
	rmSync(root, { force: true, recursive: true });
});

describe("README component list", () => {
	it("lists every component in reading order with its escaped usage note", () => {
		expect(componentList(catalog.exports, barrel)).toBe(expected);
	});

	it("labels every known group and keeps them in reading order", () => {
		const labels = [
			["foundations", "Foundations"],
			["layout", "Layout"],
			["actions", "Actions"],
			["forms", "Forms"],
			["inputs", "Special fields"],
			["reading", "Text to read"],
			["editor", "Text to write"],
			["navigation", "Navigation"],
			["data", "Data display"],
			["charts", "Charts"],
			["feedback", "Feedback and overlays"],
			["messaging", "Messaging"],
			["media", "Media"],
		] as const;
		// Names sort in the reverse of the reading order, so only the group order can restore it.
		const reversed = labels
			.map(([group], index) => `export { default as C${String(90 - index)} } from "@/components/${group}/C";`)
			.join("\n");
		const lines = componentList([], reversed).split("\n");
		expect(lines[0]).toMatch(/^13 components\./u);
		expect(lines.slice(2).map((line) => /\*\*(?<label>.+):\*\*/u.exec(line)?.groups?.["label"])).toEqual(
			labels.map(([, label]) => label),
		);
	});

	it("replaces only the text between the markers and requires both in order", () => {
		expect(withComponents("<!-- components:start --><!-- components:end -->", "list")).toBe(
			"<!-- components:start -->\n\nlist\n\n<!-- components:end -->",
		);
		const readme = "# Title\n\n<!-- components:start -->\nold\n<!-- components:end -->\n\nMore.\n";
		expect(withComponents(readme, "new")).toBe(
			"# Title\n\n<!-- components:start -->\n\nnew\n\n<!-- components:end -->\n\nMore.\n",
		);
		const error = "Add <!-- components:start --> and <!-- components:end --> to README.md";
		expect(() => withComponents("<!-- components:end -->", "new")).toThrow(error);
		expect(() => withComponents("<!-- components:start -->", "new")).toThrow(error);
		expect(() => withComponents("<!-- components:end -->\n<!-- components:start -->", "new")).toThrow(error);
	});
});

describe("README sync", () => {
	it("reads named exports from the catalog and rejects any other shape", () => {
		const entries = [{ name: "A" }, { name: "B", description: "b", usage: { use: "c" } }];
		expect(readCatalog(JSON.stringify({ exports: entries, version: 1 }))).toEqual(entries);
		const error = "api/catalog.json needs a list of named exports. Run node tools/pack.ts --update-api.";
		for (const text of [
			"null",
			"1",
			"{}",
			'{"exports": {}}',
			'{"exports": [null]}',
			'{"exports": ["A"]}',
			'{"exports": [{"description": "x"}]}',
			'{"exports": [{"name": 1}]}',
			'{"exports": [{"name": "A"}, {"name": "B", "description": 2}]}',
			'{"exports": [{"name": "A", "usage": null}]}',
			'{"exports": [{"name": "A", "usage": {"use": 2}}]}',
		]) {
			expect(() => readCatalog(text)).toThrow(error);
		}
	});

	it("reports a stale list without writing, then fixes it and reports it current", async () => {
		const cwd = join(root, "repo");
		mkdirSync(join(cwd, "api"), { recursive: true });
		mkdirSync(join(cwd, "src"));
		writeFileSync(join(cwd, "api/catalog.json"), JSON.stringify(catalog));
		// The list covers both entries of the package.
		const [last = "", ...others] = barrel.split("\n").toReversed();
		writeFileSync(join(cwd, "src/index.ts"), others.join("\n"));
		writeFileSync(join(cwd, "src/editor.ts"), last);
		const stale = "# BAUI\n\n<!-- components:start -->\n\n1 component.\n\n<!-- components:end -->\n";
		const readme = join(cwd, "README.md");
		writeFileSync(readme, stale);

		await expect(syncReadme("check", cwd)).resolves.toBe("stale");
		expect(readFileSync(readme, "utf8")).toBe(stale);

		await expect(syncReadme("write", cwd)).resolves.toBe("updated");
		const updated = readFileSync(readme, "utf8");
		expect(updated).toContain("7 components.");
		expect(updated).toContain("[Apple](src/components/zeta/Apple");
		expect(updated).not.toContain("1 component.");

		await expect(syncReadme("check", cwd)).resolves.toBe("current");
		await expect(syncReadme("write", cwd)).resolves.toBe("current");
		expect(readFileSync(readme, "utf8")).toBe(updated);
	});
});
