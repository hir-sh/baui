import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Heading from "./Heading";

test("gives section titles more visual weight than subsection titles", async ({ colorScheme, page }) => {
	const titles = h("section", null, h(Heading, null, "Orders"), h(Heading, { level: 3 }, "Awaiting payment"));
	await openUI(page, titles, colorScheme);
	const fontSize = (level: number) =>
		page.getByRole("heading", { level }).evaluate((heading) => parseFloat(getComputedStyle(heading).fontSize));
	expect(await fontSize(2)).toBeGreaterThan(await fontSize(3));
});
