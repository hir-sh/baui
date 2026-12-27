// @vitest-environment node
import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { describe, expect, it } from "vitest";

import { scripts } from "../../package.json" with { type: "json" };
import { tokenNames } from "../../tools/styles.ts";

const read = (path: string) => readFileSync(path, "utf8");
const guides = globSync(["*.md", ".agents/**/*.md", "docs/*.md", "kit/**/*.{md,txt}", "tools/**/*.md"]).sort();

// Packing writes the index of the components and the catalog.
const generated = new Set(["kit/skills/baui/references/components.md", "kit/catalog.json"]);

const prose = (text: string) => text.replace(/^\s*```[\s\S]*?^\s*```/gmu, "");

// GitHub names a heading like this in links to it.
const anchors = (text: string) =>
	[...prose(text).matchAll(/^#+ (.+)$/gmu)].map(([, heading = ""]) =>
		heading
			.toLowerCase()
			.replace(/[^\p{L}\p{N}\s_-]/gu, "")
			.replace(/\s/gu, "-"),
	);

const links = (path: string) =>
	[...prose(read(path)).matchAll(/\]\((?![a-z]+:)([^)\s#]*)(?:#([^)\s]+))?[^)]*\)/gu)].map(
		([, file = "", anchor]) => ({ anchor, target: file === "" ? path : join(dirname(path), file) }),
	);

const missing = ({ anchor, target }: { anchor: string | undefined; target: string }) => {
	if (generated.has(target)) {
		return false;
	}
	return !existsSync(target) || (anchor !== undefined && !anchors(read(target)).includes(anchor));
};

describe("Guides", () => {
	it("finds the guides and their links", () => {
		const entries = ["AGENTS.md", "docs/README.md", "kit/AGENTS.md", "kit/llms.txt", "kit/skills/baui/SKILL.md"];
		expect(guides).toEqual(expect.arrayContaining(entries));
		expect(entries.filter((path) => links(path).length === 0)).toEqual([]);
	});

	it.each(guides)("links in %s only to files and headings that exist", (path) => {
		expect(links(path).filter(missing)).toEqual([]);
	});

	it.each(guides)("names only scripts of the package in %s", (path) => {
		const named = [...read(path).matchAll(/pnpm run (?:--silent )?([a-z][\w:-]*)/gu)].map(([, name = ""]) => name);
		expect(named.filter((name) => !(name in scripts))).toEqual([]);
	});

	it("names only tokens that exist, and their real size", () => {
		const known = new Set(tokenNames());
		const text = ["docs/design.md", "docs/design-checks.md"].map(read).join("\n");
		const named = [...text.matchAll(/`(--baui-[\w-]+)`/gu)].map(([, name = ""]) => name);
		expect(named).toContain("--baui-target");
		expect(named.filter((name) => !known.has(name))).toEqual([]);
		// A size stands beside its token in a table, where the token has one size for every window.
		const styles = globSync("src/tokens/*.css").map(read).join("\n");
		const sizes = [...text.matchAll(/^\| `(--baui-[\w-]+)` +\| (\d+)px/gmu)].map(([, name = "", size]) => {
			const rem = new RegExp(`${name}: ([\\d.]+)rem;`, "u").exec(styles)?.[1];
			return { name, real: 16 * Number(rem), size: Number(size) };
		});
		expect(sizes).toHaveLength(3);
		expect(sizes.filter(({ real, size }) => real !== size)).toEqual([]);
	});

	it("lists every guide for contributors in the index", () => {
		const listed = links("docs/README.md").map(({ target }) => target);
		const pages = guides.filter((path) => path.startsWith("docs/") && path !== "docs/README.md");
		expect(pages.filter((path) => !listed.includes(path))).toEqual([]);
	});
});
