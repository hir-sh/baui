import { checkTarget } from "@e2e/checks";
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
