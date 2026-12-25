import { bounds } from "@e2e/bounds";
import { distance, look } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { painted, readable } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import Link from "@/components/actions/Link";
import Badge from "@/components/data/Badge";
import Disclosure from "@/components/feedback/Disclosure";
import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";
import Theme from "@/components/foundations/Theme";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Shell from "@/components/layout/Shell";
import Stack from "@/components/layout/Stack";

import { libraryCSS } from "../../tools/styles.ts";

test("a Theme around a page fills the window", async ({ page }) => {
	const main = h("main", null, h(Heading, { level: 1 }, "Overview"));
	const app = renderToStaticMarkup(h("div", null, h(Theme, { id: "app" }, h(Shell, null, main))));
	await page.setContent(
		`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Store</title><style>${libraryCSS()} body { margin: 0; }</style>${app}</html>`,
	);
	const { height, width } = await page.evaluate(() => ({
		height: document.documentElement.clientHeight,
		width: document.documentElement.clientWidth,
	}));
	expect(await bounds(page.locator("#app"))).toMatchObject({ top: 0, left: 0, height, width });
});

test("links that look like buttons stay readable on a hero panel in both themes", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	for (const mode of ["light", "dark"] as const) {
		const links = [
			h(Link, { href: "#start", key: "start", variant: "primary" }, "Start free"),
			h(Link, { href: "#prices", key: "prices", variant: "secondary" }, "See prices"),
			h(Link, { href: "#terms", key: "terms" }, "Read the terms"),
		];
		await openUI(page, h(Theme, { mode }, h(Panel, { variant: "hero" }, h(Cluster, null, links))), mode);
		for (const name of ["Start free", "See prices", "Read the terms"]) {
			expect(await readable(page.getByText(name)), `${name} in ${mode}`).toBeGreaterThanOrEqual(4.5);
		}
	}
});

test("a hero panel gives a display title more room than a plain one", async ({ colorScheme, page }) => {
	const panel = (name: string, size: "display" | 1) =>
		h(Panel, { "aria-label": name, key: name, variant: "hero" }, h(Stack, null, h(Heading, { size }, name)));
	await openUI(page, h(Stack, null, [panel("Start today", "display"), panel("Overview", 1)]), colorScheme);
	const room = async (name: string) => {
		const outside = await bounds(page.getByRole("region", { name }));
		return (await bounds(page.getByRole("heading", { name }))).top - outside.top;
	};
	expect(await room("Start today")).toBeGreaterThanOrEqual((await room("Overview")) + 16);
});

test("questions stand out from the page and from a panel in both themes", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	const question = (summary: string) => h(Disclosure, { key: summary, summary }, "Yes, at any time.");
	const questions = [question("On the page"), h(Panel, { key: "panel" }, question("In a panel"))];
	for (const mode of ["light", "dark"] as const) {
		await openUI(page, h(Theme, { mode, style: { padding: "1rem" } }, questions), mode);
		for (const summary of ["On the page", "In a panel"]) {
			const row = page.getByText(summary);
			const { left, top } = await bounds(row);
			const behind = await painted(page, left - 3, top + 12);
			expect(distance((await look(row)).fill, behind), `${summary} in ${mode}`).toBeGreaterThan(0.015);
		}
	}
});

test("a badge beside a title leaves the text below where it is", async ({ colorScheme, page }) => {
	const plan = (name: string, badge?: string) =>
		h(
			Stack,
			{ gap: "xs", key: name },
			h(Cluster, null, h(Heading, { size: 3 }, name), h(Badge, { hidden: badge === undefined }, badge)),
			h(Text, null, `About ${name}`),
		);
	await openUI(page, h("div", null, plan("Solo"), plan("Studio", "Most popular")), colorScheme);
	const space = async (name: string) => {
		const title = await bounds(page.getByRole("heading", { name }));
		return (await bounds(page.getByText(`About ${name}`))).top - title.bottom;
	};
	expect(await space("Studio")).toBeCloseTo(await space("Solo"), 0);
});
