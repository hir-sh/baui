import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Stack from "@/components/layout/Stack";

import Divider from "./Divider";

test("draws a full-width hairline without adding space to a gapless stack", async ({ colorScheme, page }) => {
	const topics = h(Stack, { gap: "none" }, h("p", null, "Pending"), h(Divider), h("p", null, "Archived"));
	await openUI(page, topics, colorScheme);
	const line = await bounds(page.getByRole("separator"));
	const pending = await bounds(page.getByText("Pending"));
	expect(line.width).toBe(pending.width);
	expect(line.height).toBe(1);
	expect(line.top).toBe(pending.bottom);
	expect(line.bottom).toBe((await bounds(page.getByText("Archived"))).top);
});
