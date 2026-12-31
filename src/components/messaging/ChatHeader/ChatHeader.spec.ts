import { bounds, inline } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import IconButton from "@/components/actions/IconButton";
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

test("starts with the messages and keeps the channel at the end", async ({ colorScheme, page }) => {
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
		const header = await bounds(page.getByRole("region", { name }).locator("header"));
		const heading = await bounds(page.getByRole("heading", { name }));
		const channel = await bounds(page.getByText(`${name} email`));
		const messages = await bounds(page.getByText(`${name} history`));
		expect(header.left).toBeCloseTo(messages.left, 0);
		expect(header.right).toBeCloseTo(messages.right, 0);
		expect(channel[end]).toBeCloseTo(header[end], 0);
		expect(channel.top).toBeLessThan(heading.bottom);
		expect(messages.top).toBeGreaterThan(header.bottom);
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

test("a link to the details keeps clear of the button after it", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 390, height: 700 });
	const details = { href: "#details", to: "details" } as const;
	const header = (dir: "ltr" | "rtl") =>
		h(
			Chat,
			{ "aria-labelledby": dir, dir },
			h(
				ChatHeader,
				{ name: `Ada ${dir}`, nameId: dir },
				h(InboxStepLink, { ...details, "aria-label": `About Ada ${dir}` }, "i"),
				h(InboxStepLink, details, `Orders ${dir}`),
				h(IconButton, { "aria-label": `Done ${dir}`, variant: "secondary" }, "x"),
			),
		);
	await openUI(page, h("div", null, header("ltr"), header("rtl")), colorScheme);
	for (const dir of ["ltr", "rtl"]) {
		const [about, orders, done] = await Promise.all([
			bounds(page.getByRole("link", { name: `About Ada ${dir}` })),
			bounds(page.getByRole("link", { name: `Orders ${dir}` })),
			bounds(page.getByRole("button", { name: `Done ${dir}` })),
		]);
		expect(inline(orders, dir).start - inline(about, dir).end).toBeGreaterThanOrEqual(6);
		expect(inline(done, dir).start - inline(orders, dir).end).toBeGreaterThanOrEqual(6);
	}
});
