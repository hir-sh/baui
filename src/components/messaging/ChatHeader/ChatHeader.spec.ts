import { bounds, inline } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Badge from "@/components/data/Badge";
import Avatar from "@/components/media/Avatar";
import Chat from "@/components/messaging/Chat";
import InboxStepLink from "@/components/messaging/InboxStepLink";

import ChatHeader from "./ChatHeader";

const conversation = (width: string, name: string, dir: "ltr" | "rtl" = "ltr") =>
	h(
		Chat,
		{ "aria-labelledby": name, dir, style: { maxWidth: width } },
		h(
			ChatHeader,
			{
				avatar: h(Avatar, { alt: "", name: "Ada Lee", size: "lg" }),
				name,
				nameId: name,
				subtitle: `${name} asked about an order`,
			},
			h(Badge, { tone: "info" }, `${name} email`),
		),
		h("p", null, `${name} history`),
	);

test("draws the hairline across the whole conversation and keeps the channel at the end", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 900, height: 700 });
	await openUI(
		page,
		h("div", null, conversation("40rem", "Wide"), conversation("40rem", "Mirrored", "rtl")),
		colorScheme,
	);
	for (const [name, end] of [
		["Wide", "right"],
		["Mirrored", "left"],
	] as const) {
		// Inside the panel's border, which forced colors add.
		const chat = await page.getByRole("region", { name }).evaluate((element) => {
			const left = element.getBoundingClientRect().left + element.clientLeft;
			return { left, right: left + element.clientWidth };
		});
		const header = await bounds(page.getByRole("region", { name }).locator("header"));
		const heading = await bounds(page.getByRole("heading", { name }));
		const channel = await bounds(page.getByText(`${name} email`));
		expect(header.left).toBeCloseTo(chat.left, 0);
		expect(header.right).toBeCloseTo(chat.right, 0);
		await expect(page.getByRole("region", { name }).locator("header")).toHaveCSS("border-bottom-style", "solid");
		expect(Math.abs(channel[end] - header[end])).toBeGreaterThan(8);
		expect(channel.top).toBeLessThan(heading.bottom);
		expect((await bounds(page.getByText(`${name} history`))).top).toBeGreaterThan(header.bottom);
	}
});

test("moves the channel under the name in a narrow conversation", async ({ colorScheme, page }) => {
	await openUI(page, conversation("19rem", "Narrow"), colorScheme);
	const subtitle = await bounds(page.getByText("Narrow asked about an order"));
	const channel = await bounds(page.getByText("Narrow email"));
	expect(channel.top).toBeGreaterThanOrEqual(subtitle.bottom);
	expect(channel.left).toBeCloseTo(subtitle.left, 0);
});

test("the way back, the name and a link to the details share one row on a phone", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 360, height: 700 });
	const header = (dir: "ltr" | "rtl") =>
		h(
			Chat,
			{ "aria-labelledby": dir, dir },
			h(
				ChatHeader,
				{
					avatar: h(Avatar, { alt: "", name: "Ada Lee", size: "lg" }),
					back: h(InboxStepLink, { "aria-label": `Back ${dir}`, href: "#list", to: "list" }),
					name: `Ada Lee ${dir}`,
					nameId: dir,
					subtitle: "Order #1042",
				},
				h(InboxStepLink, { href: "#details", to: "details" }, `Orders ${dir}`),
			),
		);
	await openUI(page, h("div", null, header("ltr"), header("rtl")), colorScheme);
	for (const dir of ["ltr", "rtl"]) {
		const [back, name, details] = await Promise.all([
			bounds(page.getByRole("link", { name: `Back ${dir}` })),
			bounds(page.getByRole("heading", { name: `Ada Lee ${dir}` })),
			bounds(page.getByRole("link", { name: `Orders ${dir}` })),
		]);
		expect(inline(back, dir).end).toBeLessThan(inline(name, dir).start);
		expect(inline(name, dir).end).toBeLessThanOrEqual(inline(details, dir).start);
		for (const link of [back, details]) {
			expect(link.top).toBeLessThan(name.bottom);
			expect(link.bottom).toBeGreaterThan(name.top);
		}
	}
});
