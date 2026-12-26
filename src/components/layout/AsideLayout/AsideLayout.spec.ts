import { bounds, inline } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import AsideLayout from "./AsideLayout";

const view = (width: number, narrow?: "after" | "before") =>
	h(
		"div",
		{ style: { inlineSize: width, maxInlineSize: "none" } },
		h(
			AsideLayout,
			{ aside: h("p", { style: { margin: 0 } }, "Order"), narrow },
			h("p", { style: { blockSize: 2000, margin: 0 } }, "Address"),
		),
	);

for (const dir of ["ltr", "rtl"]) {
	test(`the narrow column stays in view at the end side in ${dir}`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width: 1280, height: 700 });
		await openUI(page, view(1100), colorScheme, dir);
		const [address, order] = await Promise.all([
			bounds(page.getByText("Address")),
			bounds(page.getByText("Order")),
		]);
		expect(inline(order, dir).start).toBeGreaterThan(inline(address, dir).end);
		expect(order.top).toBeCloseTo(address.top, 0);
		await page.evaluate(() => {
			window.scrollTo(0, 900);
		});
		await expect(page.getByText("Order")).toBeInViewport();
	});
}

test("the ring of a focused control in the narrow column is whole", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 700 });
	const link = h("a", { href: "#pay", style: { display: "block" } }, "Pay");
	await openUI(
		page,
		h("div", { style: { inlineSize: 1100, maxInlineSize: "none" } }, h(AsideLayout, { aside: link }, "Address")),
		colorScheme,
	);
	await page.getByRole("link").focus();
	const [ring, side] = await Promise.all([bounds(page.getByRole("link")), bounds(page.locator(".baui-aside-side"))]);
	const reach = await page.getByRole("link").evaluate((element) => {
		const { outlineOffset, outlineWidth } = getComputedStyle(element);
		return Number.parseFloat(outlineOffset) + Number.parseFloat(outlineWidth);
	});
	expect(ring.left - side.left).toBeGreaterThanOrEqual(reach);
	expect(side.right - ring.right).toBeGreaterThanOrEqual(reach);
	expect(ring.top - side.top).toBeGreaterThanOrEqual(reach);
});

for (const narrow of ["after", "before"] as const) {
	test(`both share one column on a phone, the narrow one ${narrow} the text`, async ({ colorScheme, page }) => {
		await openUI(page, view(300, narrow), colorScheme);
		const [address, order] = await Promise.all([
			bounds(page.getByText("Address")),
			bounds(page.getByText("Order")),
		]);
		expect(order.left).toBeCloseTo(address.left, 0);
		expect(order.top > address.top).toBe(narrow === "after");
	});
}
