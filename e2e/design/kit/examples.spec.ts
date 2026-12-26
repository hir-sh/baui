import { globSync } from "node:fs";

import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Page } from "@playwright/test";

const files = globSync("*.tsx", { cwd: "kit/examples" }).map((file) => file.replace(".tsx", ""));

// The addresses in the examples lead to files of the app that copies them.
const mountExamples = async (page: Page, file: string, colorScheme: string | null | undefined) => {
	await page.route(/\/(?:photos|media)\//u, (route) => route.fulfill({ status: 200, body: "" }));
	await mountUI(
		page,
		`import { Shell, Stack, Theme } from "./src";
		import * as examples from "./kit/examples/${file}";
		const mode = ${JSON.stringify(colorScheme === "dark" ? "dark" : "light")};
		const all = Object.entries(examples);
		const host = document.createElement("div");
		document.querySelector("main").replaceWith(host);
		const parts = all.map(([name, Example]) => h("div", { id: name, key: name }, h(Example)));
		const main = h("main", null, h("h1", { className: "baui-sr" }, "Examples"), h(Stack, { gap: "xl" }, parts));
		createRoot(host).render(h(Theme, { lang: "en", mode }, h(Shell, null, main)));`,
		colorScheme,
	);
	await expect(page.locator("[id$=Example]").first()).toBeVisible();
};

for (const file of files) {
	// Every example stands in the page as an agent copies it. The fixture runs axe and measures the overflow.
	test(`the ${file} examples stand on a page`, async ({ colorScheme, page }) => {
		await mountExamples(page, file, colorScheme);
		const empty = await page
			.locator("[id$=Example]")
			.evaluateAll((all) => all.filter((node) => node.getBoundingClientRect().height < 8).map(({ id }) => id));
		expect(empty).toEqual([]);
	});
}

test("the focus stays on the page when a control of an example goes away", async ({ colorScheme, page }) => {
	await mountExamples(page, "data", colorScheme);
	const recipients = page.getByRole("group", { name: "Recipients" });
	const remove = (name: string) => recipients.getByRole("button", { name: `Remove ${name}` });
	await remove("Ines Moreau").press("Enter");
	await expect(remove("Sam Ortiz")).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(recipients).toBeFocused();
	await mountExamples(page, "feedback", colorScheme);
	const result = page.locator("#AlertExample").getByRole("status");
	await expect(result).toHaveText("");
	await page.getByRole("button", { name: "Try again" }).press("Enter");
	await expect(page.getByRole("heading", { name: "Payment" })).toBeFocused();
	await expect(result).toHaveText("Paid");
});

test("a dialog and a drawer give the focus back", async ({ colorScheme, page }) => {
	await mountExamples(page, "overlays", colorScheme);
	const refund = page.locator("#DialogExample button").first();
	await refund.press("Enter");
	await page.getByRole("button", { name: "Refund €49" }).press("Enter");
	await expect(refund).toHaveText("Refunded");
	await expect(refund).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page.getByRole("dialog")).toHaveCount(0);
	const add = page.getByRole("button", { name: "Add a customer" });
	await add.press("Enter");
	await expect(page.getByRole("dialog", { name: "New customer" })).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(add).toBeFocused();
	await mountExamples(page, "dates", colorScheme);
	const appointment = page.locator("#EventCalendarExample .baui-event button").first();
	await appointment.press("Enter");
	await expect(page.getByRole("dialog")).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(appointment).toBeFocused();
});
