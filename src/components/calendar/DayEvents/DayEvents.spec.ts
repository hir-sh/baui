import { checkState, expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import DayEvents from "./DayEvents";

test("the day list opens from its date, fits the screen and closes with Escape or outside", async ({
	colorScheme,
	page,
}) => {
	const items = ["Meet the farmers", "Weekly report", "Gift wrapping station"].map((name) =>
		h("li", { key: name, className: "baui-event", "data-variant": "row" }, h("a", { href: "#a" }, name)),
	);
	const list = h(DayEvents, {
		id: "day",
		level: 2,
		title: "Thursday, December 10, 2026",
		empty: "Nothing",
		children: items,
	});
	await openUI(page, h("div", null, h("button", { popoverTarget: "day", type: "button" }, "10"), list), colorScheme);
	const opener = page.getByRole("button", { name: "10" });
	const day = page.getByRole("region", { name: "Thursday, December 10, 2026" });
	await opener.press("Enter");
	await expect(day).toBeInViewport({ ratio: 1 });
	await expect(day.getByRole("link")).toHaveCount(3);
	await page.keyboard.press("Tab");
	await expect(day.getByRole("link").first()).toBeFocused();
	await checkState(page);
	await page.keyboard.press("Escape");
	await expect(day).toBeHidden();
	await expect(opener).toBeFocused();
	await opener.click();
	await page.getByRole("heading", { name: "Workspace" }).click();
	await expect(day).toBeHidden();
});
