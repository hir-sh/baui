import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Cluster from "@/components/layout/Cluster";

import Stack from "./Stack";

test("keeps a label and hint closer together than the next group", async ({ colorScheme, page }) => {
	const pair = h(Stack, { gap: "xs" }, h("span", null, "Stock"), h("small", null, "Updated today"));
	await openUI(page, h(Stack, { gap: "lg" }, pair, h("span", null, "Orders")), colorScheme);
	const label = await bounds(page.getByText("Stock"));
	const hint = await bounds(page.getByText("Updated today"));
	const orders = await bounds(page.getByText("Orders"));
	expect(hint.top - label.bottom).toBeCloseTo(4, 0);
	expect(orders.top - hint.bottom).toBeCloseTo(24, 0);
});

test("puts items side by side in equal columns only once the stack is wide enough", async ({ colorScheme, page }) => {
	const stack = (label: string, width: string) =>
		h(
			Stack,
			{ gap: "md", rowAt: "sm", style: { maxWidth: width } },
			h("span", null, `${label} name`),
			h("span", { hidden: true }, `${label} phone`),
			h("span", null, `${label} email`),
		);
	await page.setViewportSize({ width: 800, height: 600 });
	await openUI(page, h(Stack, { gap: "lg" }, stack("Narrow", "20rem"), stack("Roomy", "30rem")), colorScheme);
	const field = (text: string) => bounds(page.getByText(text));
	const [narrowName, narrowEmail, name, email] = await Promise.all([
		field("Narrow name"),
		field("Narrow email"),
		field("Roomy name"),
		field("Roomy email"),
	]);
	expect(narrowEmail.top).toBeGreaterThan(narrowName.bottom);
	expect(narrowEmail.left).toBe(narrowName.left);
	expect(email.top).toBe(name.top);
	expect(email.left - name.right).toBeCloseTo(16, 0);
	expect(email.width).toBeCloseTo(name.width, 0);
	await expect(page.getByText("Roomy phone")).toBeHidden();
});

test("centers its items, their text and the actions among them", async ({ colorScheme, page }) => {
	const actions = h(Cluster, null, h(Button, null, "Start free"));
	const stack = h(Stack, { align: "center" }, h("p", null, "Get paid"), actions);
	await openUI(page, h("div", { "aria-label": "Page", role: "group" }, stack), colorScheme);
	const middle = async (locator: Locator) => {
		const { left, right } = await bounds(locator);
		return (left + right) / 2;
	};
	const center = await middle(page.getByRole("group", { name: "Page" }));
	expect(await middle(page.getByText("Get paid"))).toBeCloseTo(center, 0);
	expect(await middle(page.getByRole("button", { name: "Start free" }))).toBeCloseTo(center, 0);
	await expect(page.getByText("Get paid")).toHaveCSS("text-align", "center");
});

test("parts the sections of a page more than the groups in them", async ({ colorScheme, page }) => {
	const pair = (gap: "lg" | "xl" | "section") =>
		h(Stack, { gap, key: gap }, h("span", null, `${gap} above`), h("span", null, `${gap} below`));
	await openUI(page, h("div", null, pair("lg"), pair("xl"), pair("section")), colorScheme);
	const space = async (gap: string) => {
		const above = await bounds(page.getByText(`${gap} above`));
		return (await bounds(page.getByText(`${gap} below`))).top - above.bottom;
	};
	expect(await space("xl")).toBeGreaterThanOrEqual((await space("lg")) + 8);
	expect(await space("section")).toBeGreaterThanOrEqual((await space("xl")) + 40);
});
