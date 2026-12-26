import { bounds } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Step from "@/components/navigation/Step";

import Stepper from "./Stepper";

test("long step names stay in reading order", async ({ colorScheme, page }) => {
	const steps = ["Lieferadresse", "Zahlungsinformationen", "Bestellzusammenfassung"];
	await openUI(
		page,
		h(
			Stepper,
			{ lang: "de", "aria-label": "Bestellung" },
			steps.map((name) => h(Step, { key: name }, name)),
		),
		colorScheme,
	);
	await expect(page.getByRole("list", { name: "Bestellung" }).getByRole("listitem")).toHaveText(steps);
});

test("steps share a row with room and stack without, joined by a line up to the last one", async ({
	colorScheme,
	page,
}) => {
	const steps = [
		h(Step, { description: "Main St 4", key: "a", status: "complete" }, "Delivery"),
		h(Step, { key: "b", status: "error" }, "Coupon"),
		h(Step, { active: true, key: "c" }, "Payment"),
		h(Step, { key: "d" }, "Review"),
	];
	await openUI(page, h(Stepper, { "aria-label": "Checkout" }, steps), colorScheme);
	const items = page.getByRole("listitem");
	const measure = (width: number) =>
		page.setViewportSize({ width, height: 700 }).then(() =>
			items.evaluateAll((nodes) =>
				nodes.map((node) => {
					const text = node.querySelector(".baui-step-text") ?? node;
					const line = getComputedStyle(text, "::after");
					const { height, width: length } = line;
					const long = Math.max(Number.parseFloat(height), Number.parseFloat(length));
					return { line: line.content === "none" ? 0 : long, top: node.getBoundingClientRect().top };
				}),
			),
		);
	for (const [width, rows] of [
		[900, 1],
		[320, 4],
	] as const) {
		const places = await measure(width);
		expect(new Set(places.map(({ top }) => top)).size, String(width)).toBe(rows);
		expect(places.map(({ line }) => line > 8)).toEqual([true, true, true, false]);
	}
	// Done, failed, current and coming steps each have a look of their own. Forced colors tell the first one by its check.
	const looks = await page.locator(".baui-step-mark").evaluateAll((marks) =>
		marks.map((mark) => {
			const { backgroundColor, border, boxShadow } = getComputedStyle(mark);
			return [backgroundColor, border, boxShadow, mark.childElementCount].join(" ");
		}),
	);
	expect(new Set(looks).size).toBe(4);
});

test("a vertical right-to-left stepper stacks its steps and marks a problem on the current one", async ({
	colorScheme,
	page,
}) => {
	const steps = h(
		Stepper,
		{ "aria-label": "الطلب", dir: "rtl", lang: "ar", orientation: "vertical" },
		h(Step, { description: "شارع النخيل 4، الرياض", href: "#address", key: "a", status: "complete" }, "العنوان"),
		h(Step, { active: true, key: "b", status: "error", statusLabel: "رُفضت البطاقة" }, "الدفع"),
		h(Step, { key: "c" }, "المراجعة"),
	);
	await openUI(page, h("div", { style: { maxInlineSize: "20rem" } }, steps), colorScheme);
	const items = page.getByRole("list", { name: "الطلب" }).getByRole("listitem");
	const tops = await items.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().top));
	expect(tops[0]).toBeLessThan(tops[1] ?? 0);
	expect(tops[1]).toBeLessThan(tops[2] ?? 0);
	const mark = items.nth(1).locator(".baui-step-mark");
	const ring = await mark.evaluate((node) => {
		const style = getComputedStyle(node);
		return style.boxShadow !== "none" || style.borderInlineStartWidth === "2px";
	});
	expect(ring).toBe(true);
	await expect(items.nth(1)).toHaveAttribute("aria-current", "step");
	// Steps stay list items, so steps without a mark count from the list.
	await expect(items.last()).toHaveCSS("display", "list-item");
	const link = page.getByRole("link", { name: "العنوان" });
	await checkTarget(link);
	// Right to left, the name sits to the left of its mark.
	const beside = await items.first().evaluate((node) => {
		const name = node.querySelector("a")?.getBoundingClientRect();
		const circle = node.querySelector(".baui-step-mark")?.getBoundingClientRect();
		return name !== undefined && circle !== undefined && name.right <= circle.left;
	});
	expect(beside).toBe(true);
	// Linked and plain names, and the description, start the same distance from their marks.
	const insets = await items.evaluateAll((nodes) =>
		nodes.slice(0, 2).flatMap((node) => {
			const circle = node.querySelector(".baui-step-mark")?.getBoundingClientRect().left ?? 0;
			return [...node.querySelectorAll(".baui-step-text > *")].map((part) => {
				const range = document.createRange();
				range.selectNodeContents(part);
				return Math.round(circle - range.getBoundingClientRect().right);
			});
		}),
	);
	expect(new Set(insets).size).toBe(1);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
		0,
	);
});

for (const dir of ["ltr", "rtl"]) {
	test(`a compact stepper shows its marks in a row and one name on a phone, ${dir}`, async ({
		colorScheme,
		page,
	}) => {
		await page.setViewportSize({ width: 340, height: 700 });
		await openUI(
			page,
			h(
				Stepper,
				{ "aria-label": "Checkout", compact: true, dir },
				h(Step, { href: "/address", key: "a", status: "complete" }, "Address"),
				h(Step, { active: true, description: "Card or bill", key: "b" }, "Payment"),
				h(Step, { key: "c" }, "Review"),
			),
			colorScheme,
		);
		const marks = await page
			.locator(".baui-step-mark")
			.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().top));
		expect(new Set(marks.map(Math.round)).size).toBe(1);
		const list = await bounds(page.getByRole("list", { name: "Checkout" }));
		const name = await bounds(page.getByText("Payment"));
		expect(name.top).toBeGreaterThan((marks[0] ?? 0) + 30);
		expect(name.bottom).toBeLessThanOrEqual(list.bottom + 0.5);
		expect(name.right - name.left).toBeGreaterThan(200);
		const address = page.getByRole("link", { name: "Address" });
		const [target, mark, end] = await Promise.all([
			bounds(address),
			bounds(page.locator(".baui-step-mark").first()),
			bounds(page.getByRole("listitem").last()),
		]);
		expect(target.left, "The link covers its mark").toBeLessThanOrEqual(mark.left + 0.5);
		expect(target.right).toBeGreaterThanOrEqual(mark.right - 0.5);
		expect(end.width, "The last step is only its mark").toBeLessThan(60);
		await address.focus();
		await checkFocus(address);
		await expect(page.getByRole("listitem").last()).toContainText("Review");
	});
}
