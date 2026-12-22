import { activateFirst } from "@e2e/activate";
import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Heading from "@/components/foundations/Heading";
import Grid from "@/components/layout/Grid";
import Panel from "@/components/layout/Panel";

import PanelHeader from "./PanelHeader";

test("wraps a long translated title above a reachable details link in RTL", async ({ colorScheme, hasTouch, page }) => {
	const title = "Umsatzentwicklung nach Produktkategorie und Verkaufsregion";
	const header = h(PanelHeader, null, h(Heading, { id: "chart" }, title), h("a", { href: "#chart" }, "Details"));
	const chart = h(
		Panel,
		{ "aria-labelledby": "chart", dir: "rtl", lang: "de", style: { maxWidth: "18rem" } },
		header,
	);
	await openUI(page, chart, colorScheme);
	await expect(page.getByRole("banner")).toHaveCount(0);
	const region = page.getByRole("region", { name: title });
	const link = region.getByRole("link", { name: "Details" });
	const heading = await bounds(region.getByRole("heading"));
	expect((await bounds(link)).top).toBeGreaterThan(heading.bottom);
	await activateFirst(link, hasTouch);
	await expect(page).toHaveURL(/#chart$/u);
});

const link = { children: "Details", href: "#details" };
const long = "Revenue by product category and by sales region";

const panels = {
	Plain: h(PanelHeader, null, h(Heading, null, "Revenue")),
	Subtitle: h(PanelHeader, { subtitle: "This week" }, h(Heading, null, "Revenue")),
	Link: h(PanelHeader, { link }, h(Heading, null, "Revenue")),
	Both: h(PanelHeader, { link, subtitle: "Week" }, h(Heading, null, "Revenue")),
	Action: h(PanelHeader, null, h(Heading, null, "Revenue"), h(Button, null, "Export")),
	Wrapped: h(PanelHeader, null, h(Heading, null, long)),
	"Wrapped subtitle": h(PanelHeader, { subtitle: long }, h(Heading, null, "Revenue")),
};

test("titles share one line with or without a subtitle, a link or an action", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const row = Object.entries(panels).map(([label, header]) => h(Panel, { "aria-label": label, key: label }, header));
	await openUI(page, h("div", null, h(Grid, null, row)), colorScheme);
	const offsets = async () =>
		Object.fromEntries(
			await Promise.all(
				Object.keys(panels).map(async (name) => {
					const panel = page.getByRole("region", { name, exact: true });
					// The first line of text, since a title's own box can carry padding.
					const line = await panel.getByRole("heading").evaluate((heading) => {
						const range = document.createRange();
						range.selectNodeContents(heading);
						return range.getClientRects()[0]?.top ?? Number.NaN;
					});
					return [name, line - (await bounds(panel)).top] as const;
				}),
			),
		);
	const { Plain: plain = Number.NaN, ...others } = await offsets();
	for (const [name, offset] of Object.entries(others)) {
		expect(Math.abs(offset - plain), `${name} against a plain title`).toBeLessThanOrEqual(0.5);
	}
	await page.setViewportSize({ width: 375, height: 800 });
	const phone = await offsets();
	for (const name of ["Subtitle", "Link", "Both", "Wrapped", "Wrapped subtitle"]) {
		const distance = Math.abs((phone[name] ?? Number.NaN) - (phone["Plain"] ?? Number.NaN));
		expect(distance, `${name} on a phone`).toBeLessThanOrEqual(1.5);
	}
});
