import { bounds, inline } from "@e2e/bounds";
import { checkFocus } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Page } from "@playwright/test";

const open = async (page: Page, width: number, dir: string, colorScheme: string | null | undefined) => {
	await mountUI(
		page,
		`import CompareTable from "./src/components/data/CompareTable";
		const items = ["Solo", "Studio", "Team"].map((title) => ({ id: title, title, description: title === "Team" ? "Up to ten people who all work together" : "Free", action: h("a", { href: "/plans/" + title }, "Try " + title) }));
		const rows = [
			{ group: "Invoices", label: "Each month", values: { Solo: "5", Studio: "Many", Team: "All" } },
			{ label: "Reminders", help: "In your own words", values: { Solo: true, Studio: true, Team: true } },
			...Array.from({ length: ${String(width === 900 ? 24 : 1)} }, (_, at) => ({ label: "Fact " + at, values: { Solo: false, Studio: true, Team: "Yes" } })),
		];
		render(h("div", { dir: ${JSON.stringify(dir)} }, h("h1", null, "Prices"), h("div", { id: "place", style: { inlineSize: ${String(width)} } },
			h(CompareTable, { label: "Plans", items, rows, highlighted: "Studio", labels: { yes: "Included", no: "Not included" } }))));`,
		colorScheme,
	);
	return page.getByRole("region", { name: "Plans" });
};

for (const dir of ["ltr", "rtl"]) {
	test(`two things stand beside each other in a narrow place in ${dir}`, async ({ colorScheme, page }) => {
		const table = await open(page, 288, dir, colorScheme);
		const label = page.getByRole("rowheader", { name: "Each month" }).locator("span");
		const [head, solo, studio] = await Promise.all([
			bounds(label),
			bounds(page.getByRole("cell", { name: "5", exact: true })),
			bounds(page.getByRole("cell", { name: "Many" })),
		]);
		await expect(page.getByRole("row").first().getByRole("cell"), "Each value keeps its column").toHaveCount(1);
		expect(solo.top, "The label stands above its values").toBeGreaterThanOrEqual(head.bottom - 1);
		expect(studio.top).toBeCloseTo(solo.top, 0);
		expect(inline(studio, dir).start).toBeCloseTo(inline(solo, dir).end, 0);
		const place = await bounds(page.locator("#place"));
		expect(inline(studio, dir).start, "The second begins in view").toBeLessThan(inline(place, dir).end - 100);
		await table.focus();
		await checkFocus(table);
		await page.getByRole("link", { name: "Try Team" }).focus();
		await expect(page.getByRole("link", { name: "Try Team" })).toBeInViewport({ ratio: 1 });
		const after = await bounds(label);
		expect(inline(after, dir).start, "The label stays while the values move").toBeCloseTo(
			inline(head, dir).start,
			0,
		);
		await checkState(page);
	});
}

test("one fill runs through the column people should look at", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1000, height: 600 });
	await open(page, 900, "ltr", colorScheme);
	const [table, head, last] = await Promise.all([
		bounds(page.getByRole("table")),
		bounds(page.getByRole("columnheader", { name: "Studio" })),
		bounds(page.getByRole("row").last()),
	]);
	const fill = await page.getByRole("table").evaluate((node) => {
		const { blockSize, inlineSize, insetInlineStart } = getComputedStyle(node, "::before");
		return [insetInlineStart, inlineSize, blockSize].map(Number.parseFloat);
	});
	expect(fill[0]).toBeCloseTo(head.left - table.left, 0);
	expect(fill[1]).toBeCloseTo(head.width, 0);
	expect(fill[2]).toBeCloseTo(last.bottom - table.top, 0);
	const actions = await page.getByRole("link").all();
	const tops = await Promise.all(actions.map(async (action) => (await bounds(action)).top));
	expect(Math.max(...tops) - Math.min(...tops), "The steps stand on one line").toBeLessThan(1);
});

test("the names stay in view while people read down", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1000, height: 600 });
	await open(page, 900, "ltr", colorScheme);
	await page.getByText("Fact 20").scrollIntoViewIfNeeded();
	await expect(page.getByRole("columnheader", { name: "Studio" })).toBeInViewport({ ratio: 0.9 });
});

test("the names stop below a bar at the top of the page", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1200, height: 600 });
	await mountUI(
		page,
		`import CompareTable from "./src/components/data/CompareTable";
		import Shell from "./src/components/layout/Shell";
		import Navbar from "./src/components/navigation/Navbar";
		import NavbarLink from "./src/components/navigation/NavbarLink";
		const items = ["Solo", "Studio"].map((title) => ({ id: title, title }));
		const rows = Array.from({ length: 24 }, (_, at) => ({ label: "Fact " + at, values: { Solo: false, Studio: true } }));
		render(h(Shell, null, h(Navbar, { "aria-label": "Shop", position: "sticky" }, h(NavbarLink, { href: "#a" }, "Plans")),
			h("h1", null, "Prices"), h(CompareTable, { label: "Plans", items, rows, labels: { yes: "Included", no: "Not included" } })));`,
		colorScheme,
	);
	await page.getByText("Fact 20").scrollIntoViewIfNeeded();
	const [bar, name] = await Promise.all([
		bounds(page.getByRole("navigation", { name: "Shop" })),
		bounds(page.locator(".baui-versus-title").first()),
	]);
	expect(bar.top).toBeGreaterThanOrEqual(0);
	expect(name.top).toBeGreaterThanOrEqual(bar.bottom);
	expect(name.bottom).toBeLessThan(300);
});
