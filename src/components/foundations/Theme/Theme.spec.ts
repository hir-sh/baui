import { enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { series } from "@tests/chartData";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Chart from "@/components/charts/Chart";
import Badge from "@/components/data/Badge";
import Heading from "@/components/foundations/Heading";

import Theme from "./Theme";

test("consumer fonts and both chart colors reach their rendered roles", async ({ colorScheme, page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	const style = {
		"--baui-primary": "#9375e5",
		"--baui-secondary": "#bf7638",
		"--baui-body-font": "monospace",
		"--baui-display-font": "serif",
	};
	await openUI(
		page,
		h(
			Theme,
			{ style, mode: colorScheme === "dark" ? "dark" : "light" },
			h(Heading, null, "Performance"),
			h("p", null, "Readings"),
			h(Chart, series),
		),
		colorScheme,
	);
	await expect(page.getByText("Readings", { exact: true })).toHaveCSS("font-family", "monospace");
	await expect(page.getByRole("heading", { name: "Performance" })).toHaveCSS("font-family", "serif");
	await expect(page.locator(".baui-chart-line")).toHaveCSS("stroke", "rgb(147, 117, 229)");
	await expect(page.locator(".baui-chart-comparison")).toHaveCSS("stroke", "rgb(191, 118, 56)");
});

test("a nested theme restores the light scheme but inherits text direction", async ({ colorScheme, page }) => {
	const content = h(
		Theme,
		{ dir: "rtl", lang: "ar", mode: "dark" },
		h("p", null, "الطلبات"),
		h(Theme, null, h("p", null, "قيد الشحن")),
	);
	await page.emulateMedia({ forcedColors: "none" });
	await openUI(page, content, colorScheme);
	await expect(page.getByText("الطلبات")).toHaveCSS("color-scheme", "dark");
	const status = page.getByText("قيد الشحن");
	await expect(status).toHaveCSS("color-scheme", "light");
	await expect(status).toHaveCSS("direction", "rtl");
});

test("app classes and variables stay separate and app overrides win", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	await openUI(page, h(Theme, null, h(Button, null, "Save"), h(Button, { className: "custom" }, "Edit")));
	const save = page.getByRole("button", { name: "Save" });
	const background = await save.evaluate((el) => getComputedStyle(el).backgroundColor);
	await page.evaluate(() => {
		const outside = document.createElement("button");
		outside.className = "action";
		outside.textContent = "Host";
		document.body.append(outside);
		const style = document.createElement("style");
		style.textContent = `:root { --action: hotpink; --target: 150px; }
			.action { background: var(--action); color: black; }
			.custom { border-radius: 3px; }`;
		document.head.prepend(style);
	});
	await expect(page.getByRole("button", { name: "Host" })).toHaveCSS("background-color", "rgb(255, 105, 180)");
	await expect(save).toHaveCSS("background-color", background);
	await expect(save).not.toHaveCSS("min-height", "150px");
	await expect(page.getByRole("button", { name: "Edit" })).toHaveCSS("border-radius", "3px");
});

test("a word longer than its line breaks inside its own box at 200% text", async ({ colorScheme, page }) => {
	const word = "Aufmerksamkeitsdefizitstörungen";
	const parts = h(
		"div",
		{ style: { display: "flex", flexWrap: "wrap", gap: "0.5rem" } },
		h(Heading, null, word),
		h("p", null, word),
		h(Badge, { tone: "green" }, word),
		h(Button, null, word),
	);
	await openUI(page, parts, colorScheme);
	await enlarge(page, 320);
	const texts = page.getByText(word);
	await expect(texts).toHaveCount(4);
	const spills = await texts.evaluateAll((elements) =>
		elements.map((element) => {
			const range = document.createRange();
			range.selectNodeContents(element);
			return range.getBoundingClientRect().right - element.getBoundingClientRect().right;
		}),
	);
	expect(Math.max(...spills)).toBeLessThanOrEqual(0);
});
