import { activateFirst } from "@e2e/activate";
import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Heading from "@/components/foundations/Heading";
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
