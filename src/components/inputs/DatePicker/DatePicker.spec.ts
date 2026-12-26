import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import { type ComponentProps, createElement as h } from "react";

import DatePicker from "./DatePicker";

const props = {
	"aria-label": "Delivery",
	defaultValue: "2027-01-14",
	labels: { open: "Open calendar", previous: "Previous month", next: "Next month" },
	lang: "en-GB",
	name: "day",
} satisfies ComponentProps<typeof DatePicker>;

for (const dir of ["ltr", "rtl"] as const) {
	test(`the month opens beside its button and closes after a day, ${dir}`, async ({ colorScheme, page }) => {
		await mountUI(
			page,
			`import DatePicker from "./src/components/inputs/DatePicker";
			document.documentElement.dir = "${dir}";
			render(h(DatePicker, ${JSON.stringify(props)}));`,
			colorScheme,
		);
		const field = page.getByLabel("Delivery");
		const opener = page.getByRole("button", { name: "Open calendar" });
		await checkTarget(opener);
		await opener.press("Enter");
		const panel = page.getByRole("region", { name: "Open calendar" });
		await expect(panel).toBeInViewport({ ratio: 1 });
		await checkState(page);
		await page.getByRole("button", { name: "Next month" }).click();
		await expect(panel).toBeVisible();
		const day = page.getByRole("button", { name: / 9 February 2027/u });
		await day.focus();
		await day.press("Enter");
		await expect(panel).toBeHidden();
		await expect(field).toHaveValue("2027-02-09");
		await checkFocus(opener);
		await opener.press("Enter");
		await expect(day).toHaveAttribute("aria-pressed", "true");
		await page.keyboard.press("Escape");
		await expect(panel).toBeHidden();
	});
}

test("the native date field works without scripts", async ({ colorScheme, noScripts, page }) => {
	for (const current of [page, noScripts]) {
		await openUI(current, h(DatePicker, props), colorScheme);
	}
	await expect(noScripts.locator("button").first()).toBeHidden();
	await noScripts.getByLabel("Delivery").fill("2027-02-09");
	await expect(noScripts.getByLabel("Delivery")).toHaveValue("2027-02-09");
	await checkState(page);
});
