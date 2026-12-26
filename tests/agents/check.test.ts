// @vitest-environment node
import { expect, it } from "vitest";

import { check } from "../../tools/catalog/check/index.js";
import { readElements } from "../../tools/catalog/check/jsx.js";
import { rules } from "../../tools/catalog/check/rules.js";
import { loadKit } from "../../tools/catalog/kit.js";
import { library, project } from "./app.ts";
import { samples } from "./samples.ts";

const uses =
	'import { Alert, Bento, BentoItem, Button, DataGrid, DataTable, Dialog, Drawer, Heading, IconButton, Link, MenuItem, MenuLink, Panel, PanelHeader, Prose, Skeleton, Theme, Tile as Card } from "@acme/baui.core";\n';

let count = 0;
const namesIn = (jsx: string) => {
	count += 1;
	const root = project(`page-${String(count)}`, { "Page.tsx": `${uses}export const Page = () => (${jsx});\n` });
	return check(library, root, ["Page.tsx"]).found.map(({ name }) => name);
};

it("has a sample for every rule", () => {
	expect(Object.keys(samples).toSorted()).toEqual(
		rules()
			.map(({ name }) => name)
			.toSorted(),
	);
});

it("says in a full sentence what to do instead", () => {
	const [place] = readElements("<table />");
	const said = rules().map(({ say }) => (typeof say === "string" ? say : place && say(place)));
	expect(
		said.filter((text) => !/^(?:A|An|Four|More|No|Nobody|Several|Styling|This|Two) .{30,}\.$/u.test(text ?? "")),
	).toEqual([]);
});

it("only asks about what may have a reason", () => {
	expect(
		rules()
			.filter(({ look }) => look === true)
			.map(({ name }) => name),
	).toEqual([
		"two-primaries",
		"button-as-link",
		"money-by-hand",
		"nameless-panel",
		"two-titles",
		"list-in-cell",
		"many-alerts",
	]);
});

it.each(["button", "dialog", "h1", "h2", "input", "meter", "progress", "select", "table", "textarea"])(
	"names the component to use in place of a plain %s",
	(tag) => {
		const [found] = check(
			library,
			project(`plain-${tag}`, { "Page.tsx": `${uses}const a = <${tag} />;` }),
		).found.filter(({ name }) => name === "own-control");
		const components = new Set(loadKit().groups.keys());
		expect(found?.say).toContain(`A plain <${tag}> `);
		expect(found?.say.match(/(?<=Use .*)[A-Z]\w+/gu)?.every((name) => components.has(name))).toBe(true);
	},
);

it.each(["Dialog", "Drawer", "EmptyState", "Menu", "Popover", "Tile"])(
	"counts what stands in a %s on its own",
	(layer) => {
		const source = `import { Alert, ${layer} } from "${library}";\nexport const a = <p><Alert /><${layer}><Alert /></${layer}></p>;`;
		expect(
			check(library, project(`layer-${layer}`, { "Page.tsx": source })).found.map(({ name }) => name),
		).not.toContain("many-alerts");
	},
);

it("knows components from the other entries of the library, and no other package", () => {
	const names = (from: string) =>
		check(
			library,
			project(`from-${from.replaceAll("/", "-")}`, {
				"Page.tsx": `import { Alert } from "${from}";\nexport const a = <p><Alert /><Alert /><Alert /></p>;`,
			}),
		).found.map(({ name }) => name);
	expect(names(`${library}/editor`)).toEqual(names(library));
	expect(names(library)).toContain("many-alerts");
	expect(names(`${library}-other`)).toEqual([]);
});

it.each(Object.entries(samples))("finds %s and leaves out what is fine", (name, { fine, wrong }) => {
	expect(wrong.map(namesIn)).toEqual(wrong.map(() => [name]));
	expect(fine.map(namesIn)).toEqual(fine.map(() => []));
});
