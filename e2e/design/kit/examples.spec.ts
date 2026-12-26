import { globSync } from "node:fs";

import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Page } from "@playwright/test";

const files = globSync("*.tsx", { cwd: "kit/examples" }).map((file) => file.replace(".tsx", ""));

// The addresses in the examples lead to files of the app that copies them.
const mountExamples = async (
	page: Page,
	file: string,
	colorScheme: string | null | undefined,
	place = "(example) => example",
) => {
	await page.route(/\/(?:photos|media)\//u, (route) => route.fulfill({ status: 200, body: "" }));
	await mountUI(
		page,
		`import { Grid, Shell, Stack, Theme } from "./src";
		import * as examples from "./kit/examples/${file}";
		const mode = ${JSON.stringify(colorScheme === "dark" ? "dark" : "light")};
		// A file may also export the words that its example shares.
		const all = Object.entries(examples).filter(([, value]) => typeof value === "function");
		const host = document.createElement("div");
		document.querySelector("main").replaceWith(host);
		const place = ${place};
		const parts = all.map(([name, Example]) => h("div", { id: name, key: name }, place(h(Example))));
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

	test(`the controls of the ${file} examples keep their height beside something taller`, async ({
		colorScheme,
		page,
	}) => {
		const beside = `(example) => h(Grid, { columns: 2 }, h("div", { className: "tall" }), h("div", { style: { display: "grid" } }, example))`;
		await mountExamples(page, file, colorScheme, beside);
		const stretched = await page.evaluate(() => {
			// A control that stands in the grid by itself fills it, as any item of a grid does.
			const controls = [
				...document.querySelectorAll<HTMLElement>("button, input, a, .baui-chip, .baui-player-bar"),
			].filter((control) => control.parentElement?.style.display !== "grid");
			const heights = () => controls.map((control) => control.getBoundingClientRect().height);
			const before = heights();
			for (const tall of document.querySelectorAll<HTMLElement>(".tall")) {
				tall.style.blockSize = "120rem";
			}
			const after = heights();
			return controls
				.filter((_, index) => (after[index] ?? 0) - (before[index] ?? 0) > 1)
				.map(
					(control) =>
						`${control.closest("[id$=Example]")?.id ?? ""}: ${control.className || control.tagName}`,
				);
		});
		expect(new Set(stretched)).toEqual(new Set());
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
