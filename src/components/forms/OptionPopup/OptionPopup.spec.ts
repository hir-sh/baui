import { bounds } from "@e2e/bounds";
import { checkAnchored, directions } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Page } from "@playwright/test";

// A field at the end of a drawer's scrolling body, with only the footer below it.
const mountDrawer = (page: Page, colorScheme: string | null | undefined, dir: string) =>
	mountUI(
		page,
		`import Drawer from "./src/components/feedback/Drawer";
		import Suggestions from "./src/components/forms/Suggestions";
		render(h("div", { dir: "${dir}" }, h(Drawer, { heading: "Edit order", open: true, footer: "Saved" },
			h("p", { style: { blockSize: "100vh" } }, "Order"),
			h(Suggestions, { "aria-label": "City", options: ["Bonn", "Bremen", "Ulm"].map((value) => ({ value })) }),
			h("p", { style: { blockSize: "100vh" } }, "Notes"))));`,
		colorScheme,
	);

test("a drawer's scrolling body never cuts off the list, which opens above a field near the end", async ({
	colorScheme,
	page,
}) => {
	const city = page.getByRole("combobox", { name: "City" });
	const popup = page.locator(".baui-suggest-popup");
	for (const [root, dir] of directions) {
		await mountDrawer(page, colorScheme, dir);
		await page.locator("html").evaluate((node, value) => {
			node.setAttribute("dir", value);
		}, root);
		await city.evaluate((node) => {
			node.scrollIntoView({ block: "end" });
		});
		await city.press("ArrowDown");
		expect(await checkAnchored(popup, city)).toBe("top");
		const [field, shown] = [await bounds(city), await bounds(popup)];
		expect(shown.left).toBeCloseTo(field.left, 0);
		expect(shown.width).toBeCloseTo(field.width, 0);
	}
	await city.evaluate((node) => {
		node.scrollIntoView({ block: "start" });
	});
	expect(await checkAnchored(popup, city)).toBe("bottom");
	// Escape closes the list first and leaves the drawer open.
	await city.press("Escape");
	await expect(popup).toBeHidden();
	await expect(page.getByRole("dialog")).toBeVisible();
});

test("a long list scrolls in the room it has and stays open while the pointer uses its edge", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 420 });
	await mountUI(
		page,
		`import Suggestions from "./src/components/forms/Suggestions";
		render(h("div", { style: { marginBlockStart: "5rem" } }, h(Suggestions, { "aria-label": "Hour",
			options: Array.from({ length: 24 }, (_, hour) => ({ value: String(hour) })) })));`,
		colorScheme,
	);
	const hour = page.getByRole("combobox", { name: "Hour" });
	await hour.press("ArrowUp");
	const popup = page.locator(".baui-suggest-popup");
	expect(await checkAnchored(popup, hour)).toBe("bottom");
	await expect(page.getByRole("option", { name: "23" })).toBeInViewport({ ratio: 1 });
	// The list is scrolled to its end, so its padding shows at the bottom edge.
	const edge = await bounds(popup);
	await page.mouse.click(edge.left + 60, edge.bottom - 3);
	await expect(hour).toBeFocused();
	await expect(popup).toBeVisible();
	await hour.press("Escape");
});

test("a list that someone scrolled shows its best match again once the text changes", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import { Combobox, Suggestions } from "./src";
		const options = Array.from({ length: 40 }, (_, index) => ({ label: "City " + (index + 1), value: "City " + (index + 1) }));
		render(h("div", null, h(Combobox, { "aria-label": "Home", emptyLabel: "None", options }),
			h(Suggestions, { "aria-label": "Work", options })));`,
		colorScheme,
	);
	for (const name of ["Home", "Work"]) {
		const field = page.getByRole("combobox", { name });
		await field.pressSequentially("cit");
		const popup = page.locator(".baui-suggest-popup:not([hidden])");
		const top = () => popup.evaluate((node) => node.scrollTop);
		await popup.evaluate((node) => {
			node.scrollTop = 600;
		});
		expect(await top()).toBeGreaterThan(300);
		await field.press("y");
		await expect.poll(top).toBe(0);
		await expect(page.getByRole("option", { exact: true, name: "City 1" })).toBeInViewport({ ratio: 1 });
		await field.press("Escape");
	}
});

test("a long list ends inside a row, so people see that more options follow", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: page.viewportSize()?.width ?? 1280, height: 800 });
	await mountUI(
		page,
		`import Suggestions from "./src/components/forms/Suggestions";
		const list = (label, description) => h(Suggestions, { "aria-label": label,
			options: Array.from({ length: 9 }, (_, index) => ({ value: "City " + (index + 1), description })) });
		render(h("div", null, list("One line"), list("Two lines", "Germany")));`,
		colorScheme,
	);
	for (const [label, cut] of [
		["One line", "City 6"],
		["Two lines", "City 5"],
	] as const) {
		const field = page.getByRole("combobox", { name: label });
		await field.press("ArrowDown");
		const edge = await bounds(page.locator(".baui-suggest-popup:not([hidden])"));
		const row = await bounds(page.getByRole("option", { name: cut }));
		const share = (edge.bottom - row.top) / row.height;
		expect(share, `Part of ${cut} that shows`).toBeGreaterThan(0.2);
		expect(share, `Part of ${cut} that shows`).toBeLessThan(0.8);
		await field.press("Escape");
	}
});
