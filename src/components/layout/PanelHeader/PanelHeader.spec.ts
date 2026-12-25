import { activateFirst } from "@e2e/activate";
import { bounds, inline, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Badge from "@/components/data/Badge";
import Field from "@/components/forms/Field";
import Input from "@/components/forms/Input";
import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import Cluster from "@/components/layout/Cluster";
import Grid from "@/components/layout/Grid";
import Panel from "@/components/layout/Panel";
import Avatar from "@/components/media/Avatar";

import PanelHeader from "./PanelHeader";

test("wraps a long translated title above a reachable details link in RTL", async ({ colorScheme, hasTouch, page }) => {
	const title = "Umsatzentwicklung nach Produktkategorie und Verkaufsregion";
	const header = h(PanelHeader, null, h(Heading, { id: "chart" }, title), h("a", { href: "#chart" }, "Details"));
	const chart = h(
		Panel,
		{ "aria-labelledby": "chart", dir: "rtl", lang: "de", style: { maxWidth: "18rem" } },
		header,
	);
	await openUI(page, chart, colorScheme);
	await expect(page.getByRole("banner")).toHaveCount(0);
	const region = page.getByRole("region", { name: title });
	const link = region.getByRole("link", { name: "Details" });
	const heading = await bounds(region.getByRole("heading"));
	expect((await bounds(link)).top).toBeGreaterThan(heading.bottom);
	await activateFirst(link, hasTouch);
	await expect(page).toHaveURL(/#chart$/u);
});

const link = { children: "Details", href: "#details" };
const long = "Revenue by product category and by sales region";

const panels = {
	Plain: h(PanelHeader, null, h(Heading, null, "Revenue")),
	Subtitle: h(PanelHeader, { subtitle: "This week" }, h(Heading, null, "Revenue")),
	Link: h(PanelHeader, { link }, h(Heading, null, "Revenue")),
	Both: h(PanelHeader, { link, subtitle: "Week" }, h(Heading, null, "Revenue")),
	Action: h(PanelHeader, null, h(Heading, null, "Revenue"), h(Button, null, "Export")),
	Wrapped: h(PanelHeader, null, h(Heading, null, long)),
	Icon: h(
		PanelHeader,
		null,
		h(Heading, null, "Revenue"),
		h(Cluster, null, "Synced", h(IconButton, { "aria-label": "Sync", variant: "quiet" }, h(Icon))),
	),
	"Wrapped subtitle": h(PanelHeader, { subtitle: long }, h(Heading, null, "Revenue")),
};

test("a subtitle stays beside its title and a control ends the row", async ({ colorScheme, page }) => {
	const title = h(Heading, null, "Sales");
	const action = h(Button, { variant: "secondary" }, "Export");
	await openUI(
		page,
		h(Panel, { "aria-label": "Sales" }, h(PanelHeader, { subtitle: "Week" }, title, action)),
		colorScheme,
	);
	const panel = page.getByRole("region", { name: "Sales" });
	const subtitle = await textBounds(panel.getByText("Week"));
	expect(subtitle.left).toBeGreaterThan((await textBounds(panel.getByRole("heading"))).right);
	const button = await bounds(panel.getByRole("button"));
	expect(button.left).toBeGreaterThan(subtitle.right);
	const [header, end] = [await bounds(panel.locator("header")), button.right];
	expect(header.right - end).toBeCloseTo(0, 0);
});

test("titles share one line with or without a subtitle, a link or an action", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const row = Object.entries(panels).map(([label, header]) => h(Panel, { "aria-label": label, key: label }, header));
	await openUI(page, h("div", null, h(Grid, null, row)), colorScheme);
	const offsets = async () =>
		Object.fromEntries(
			await Promise.all(
				Object.keys(panels).map(async (name) => {
					const panel = page.getByRole("region", { name, exact: true });
					// The first line of text, since a title's own box can carry padding.
					const line = await panel.getByRole("heading").evaluate((heading) => {
						const range = document.createRange();
						range.selectNodeContents(heading);
						return range.getClientRects()[0]?.top ?? Number.NaN;
					});
					return [name, line - (await bounds(panel)).top] as const;
				}),
			),
		);
	const { Plain: plain = Number.NaN, ...others } = await offsets();
	for (const [name, offset] of Object.entries(others)) {
		expect(Math.abs(offset - plain), `${name} against a plain title`).toBeLessThanOrEqual(0.5);
	}
	await page.setViewportSize({ width: 375, height: 800 });
	const phone = await offsets();
	for (const name of ["Subtitle", "Link", "Both", "Action", "Icon", "Wrapped", "Wrapped subtitle"]) {
		const distance = Math.abs((phone[name] ?? Number.NaN) - (phone["Plain"] ?? Number.NaN));
		expect(distance, `${name} on a phone`).toBeLessThanOrEqual(1.5);
	}
});

for (const dir of ["ltr", "rtl"]) {
	test(`a quiet link that wraps lines up with the title in ${dir}`, async ({ colorScheme, page }) => {
		const cases = {
			Action: h(PanelHeader, { link }, h(Heading, null, "Revenue"), h(Button, null, "Add order")),
			Long: h(PanelHeader, { link: { ...link, children: "Open the full report" } }, h(Heading, null, "Revenue")),
			Plain: h(PanelHeader, { link }, h(Heading, null, "Revenue")),
			Subtitle: h(PanelHeader, { link, subtitle: "This week" }, h(Heading, null, "Revenue")),
		};
		const examples = Object.entries(cases).map(([name, header]) =>
			h(Panel, { "aria-label": name, key: name, style: { maxWidth: "11rem" } }, header),
		);
		await openUI(page, h("div", null, h("style", null, "html{font-size:200%}"), examples), colorScheme, dir);
		for (const name of Object.keys(cases)) {
			const panel = page.getByRole("region", { name });
			const title = await textBounds(panel.getByRole("heading"));
			const wrapped = await textBounds(panel.getByRole("link"));
			expect(wrapped.top, `${name}: the link wraps`).toBeGreaterThan(title.bottom);
			// Forced colors add a border of 1px.
			const distance = inline(wrapped, dir).start - inline(title, dir).start;
			expect(Math.abs(distance), `${name}: link against the title`).toBeLessThanOrEqual(1);
		}
	});
}

test("a quiet link beside the title ends on the panel's edge", async ({ colorScheme, page }) => {
	const headers = [undefined, "Week"].map((subtitle) =>
		h(PanelHeader, { key: subtitle, link, subtitle }, h(Heading, null, "Sales")),
	);
	await openUI(page, h("div", null, headers), colorScheme);
	for (const header of await page.locator(".baui-panel-header").all()) {
		const { right } = await bounds(header);
		const label = await textBounds(header.getByRole("link"));
		expect(Math.abs(label.right - right)).toBeLessThanOrEqual(1);
	}
});

test("on a phone the header's link stays beside a field", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	const store = h(Field, {
		children: (props) => h(Input, props),
		label: "Store",
		style: { inlineSize: "8rem" },
	});
	await openUI(page, h(PanelHeader, { link: { children: "All", href: "#all" } }, store), colorScheme);
	const field = await bounds(page.locator(".baui-field"));
	const all = await bounds(page.getByRole("link", { name: "All" }));
	expect(all.left).toBeGreaterThan(field.right);
	expect(all.bottom).toBeLessThanOrEqual(field.bottom);
});

test("a quiet button's icon ends on the panel's edge, and a filled one keeps its distance below", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 800 });
	const more = h(IconButton, { "aria-label": "More", variant: "quiet" }, h(Icon));
	const menu = h("div", { popover: "auto" }, "Print");
	const views = {
		alone: h(PanelHeader, null, h(Heading, null, "Orders"), more),
		grouped: h(PanelHeader, null, h(Heading, null, "Orders"), h(Cluster, null, h(Button, null, "Add"), more, menu)),
	};
	for (const dir of ["ltr", "rtl"]) {
		for (const [name, header] of Object.entries(views)) {
			await openUI(page, h(Panel, null, header, h("p", null, "3 orders")), colorScheme, dir);
			const row = await bounds(page.locator(".baui-panel-header"));
			const icon = await bounds(page.locator("svg"));
			expect(inline(icon, dir).end, name).toBeCloseTo(inline(row, dir).end, 0);
		}
		const add = await bounds(page.getByRole("button", { name: "Add" }));
		expect((await bounds(page.getByText("3 orders"))).top - add.bottom).toBeGreaterThanOrEqual(8);
	}
});

test("a subtitle follows a title with an avatar before it and a badge after it", async ({ colorScheme, page }) => {
	const title = [
		h(Avatar, { alt: "", key: "face", name: "Aylin Kaya" }),
		h(Heading, { key: "name" }, "Aylin Kaya"),
		h(Badge, { key: "state" }, "Open"),
	];
	await openUI(page, h(Panel, { "aria-label": "Order" }, h(PanelHeader, { subtitle: "Today" }, title)), colorScheme);
	const name = await textBounds(page.getByRole("heading", { name: "Aylin Kaya" }));
	const badge = await bounds(page.getByText("Open", { exact: true }));
	const subtitle = await textBounds(page.getByText("Today"));
	expect(badge.left).toBeGreaterThan(name.right);
	expect(subtitle.left).toBeGreaterThan(badge.right);
	expect(subtitle.left - name.right).toBeLessThan(120);
});
