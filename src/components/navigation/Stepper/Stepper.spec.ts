import { bounds, inline, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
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

test("a long name in a compact stepper wraps below the marks at 200% text", async ({ colorScheme, page }) => {
	const names = ["Address", "Check your whole order and send it", "Done"];
	const steps = names.map((name, place) => h(Step, { active: place === 1, key: name }, name));
	const after = h("p", null, "Below");
	await openUI(page, h("div", null, h(Stepper, { "aria-label": "Order", compact: true }, steps), after), colorScheme);
	await enlarge(page, 340);
	const name = page.getByText("Check your whole order");
	expect(await brokenWords(name)).toEqual([]);
	expect(await name.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
	const [text, mark, below] = await Promise.all([
		textBounds(name),
		bounds(page.locator(".baui-step-mark").last()),
		bounds(page.getByText("Below")),
	]);
	expect(text.bottom - text.top, "Several lines").toBeGreaterThan(60);
	expect(text.top).toBeGreaterThanOrEqual(mark.bottom);
	expect(below.top, "The list grows with the name").toBeGreaterThanOrEqual(text.bottom);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("a compact stepper keeps the numbers of its steps", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 340, height: 700 });
	const look = async (compact: boolean, active: number) => {
		const steps = ["a", "b", "c"].map((key, place) => h(Step, { active: place === active, key }, "Step"));
		await openUI(page, h(Stepper, { "aria-label": "Order", compact, start: 4 }, steps), colorScheme);
		const shots = [];
		for (const mark of await page.locator(".baui-step-mark").all()) {
			// Every mark is drawn on the same spot, so only its number can differ.
			await mark.evaluate((node) => {
				node.style.cssText = "position: fixed; inset: 0 auto auto 0; margin: 0; z-index: 9";
			});
			shots.push(await mark.screenshot());
			await mark.evaluate((node) => {
				node.removeAttribute("style");
			});
		}
		return shots.map((shot) => shot.toString("base64"));
	};
	for (const active of [0, 1, 2]) {
		const shown = await look(true, active);
		expect(new Set(shown).size).toBe(3);
		expect(shown).toEqual(await look(false, active));
	}
});

for (const dir of ["ltr", "rtl"]) {
	test(`a short name stays out of sight in a compact stepper, ${dir}`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width: 390, height: 700 });
		const steps = [
			h(Step, { href: "#to", key: "to", status: "complete" }, "To"),
			h(Step, { key: "by", status: "complete" }, "By"),
			h(Step, { active: true, key: "pay" }, "Payment"),
			h(Step, { href: "#ok", key: "ok" }, "Ok"),
		];
		await openUI(page, h(Stepper, { "aria-label": "Order", compact: true }, steps), colorScheme, dir);
		for (const text of ["To", "By", "Ok"]) {
			const name = page.getByText(text, { exact: true });
			const [box, words] = await Promise.all([bounds(name), textBounds(name)]);
			expect(inline(words, dir).start, `${text} starts where its box is cut off`).toBeGreaterThanOrEqual(
				inline(box, dir).end - 0.5,
			);
		}
	});
}
