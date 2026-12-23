import { bounds, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import DataTable from "@/components/data/DataTable";
import List from "@/components/data/List";
import ListItem from "@/components/data/ListItem";

import Avatar from "./Avatar";

test("a wide portrait is cropped to a circle without stretching", async ({ colorScheme, page }) => {
	const src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="32"/>')}`;
	await openUI(page, h(Avatar, { alt: "Sam", src }), colorScheme);
	const portrait = page.getByRole("img", { name: "Sam" });
	await expect(portrait).toHaveJSProperty("naturalWidth", 64);
	await expect(portrait).toHaveCSS("object-fit", "cover");
	await expect(portrait).toHaveCSS("border-radius", "50%");
	await expect(portrait).toHaveCSS("width", "32px");
	await expect(portrait).toHaveCSS("height", "32px");
});

test("an avatar in a list or a table is 40px wide, unless it names a size", async ({ colorScheme, page }) => {
	const sizes = [{}, { size: "sm" }, { size: "md" }, { size: "lg" }, { size: "xl" }] as const;
	const avatars = sizes.map((size, key) => h(Avatar, { alt: "", key, name: "Sam Rivera", ...size }));
	const list = h(
		List,
		null,
		avatars.map((media, key) => h(ListItem, { key, media, title: "Order" })),
	);
	const rows = avatars.map((avatar, key) => h("tr", { key }, h("td", { "data-cell": "primary" }, avatar, "Order")));
	const table = h(DataTable, { "aria-label": "Orders" }, h("tbody", null, rows));
	await openUI(page, h("div", null, list, table), colorScheme);
	for (const view of [page.getByRole("list"), page.getByRole("table")]) {
		const widths = await view
			.locator(".baui-avatar")
			.evaluateAll((all) => all.map((one) => one.getBoundingClientRect().width));
		expect(widths).toEqual([40, 24, 32, 40, 48]);
	}
});

test("the smallest initials are readable and fit their circle", async ({ colorScheme, page }) => {
	await openUI(page, h(Avatar, { alt: "Mia Weber", name: "Mia Weber", size: "sm" }), colorScheme);
	const avatar = page.getByRole("img", { name: "Mia Weber" });
	expect(Number.parseFloat(await avatar.evaluate((element) => getComputedStyle(element).fontSize))).toBe(10);
	const [circle, text] = await Promise.all([bounds(avatar), textBounds(avatar)]);
	expect(text.right - text.left).toBeLessThan(circle.width - 2);
});

const src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="teal"/></svg>')}`;
const people = [
	{ name: "Avery Lee", src },
	{ name: "Mia Chen", size: "sm", src },
	{ name: "Kai Reed", size: "xl", src },
	{ name: "Sam Rivera" },
	{ name: "Alexandria Montgomery of the northern warehouse", src },
	{ name: "Noor Haddad", src },
] as const;

const customers = (width: string, { compact = false, hidden = false } = {}) => {
	const head = ["Customer", "Product", "Amount"].map((label) => h("th", { key: label, scope: "col" }, label));
	const rows = people.map(({ name, ...avatar }) =>
		h(
			"tr",
			{ key: name },
			h("td", { "data-cell": "primary" }, h(Avatar, { alt: "", hidden, name, ...avatar }), name),
			h("td", { "data-cell": "secondary" }, "Bag"),
			h("td", { "data-cell": "amount", style: { height: compact ? undefined : "8rem" } }, "$10"),
		),
	);
	const scrollProps = { style: { maxWidth: "100%", width } };
	return h(
		DataTable,
		{ "aria-label": "Customers", compact, scrollProps },
		h("thead", null, h("tr", null, head)),
		h("tbody", null, rows),
	);
};

// The text itself, since a cell's own box can fill the row while its content sits off center.
const textBox = (cell: Locator) =>
	cell.evaluate((element) => {
		const range = document.createRange();
		range.selectNodeContents(element.lastChild ?? element);
		const { height, left, right, top } = range.getBoundingClientRect();
		return { left, middle: top + height / 2, right };
	});

// Distance from the page's start side, so both directions compare the same way.
const start = ({ left, right }: { left: number; right: number }, dir: string) => (dir === "rtl" ? -right : left);

const measure = async (row: Locator) => {
	const avatar = await bounds(row.locator(".baui-avatar"));
	const name = await textBox(row.locator("[data-cell=primary]"));
	return {
		avatar: avatar.top + avatar.height / 2,
		gap: Math.max(name.left - avatar.right, avatar.left - name.right),
		name: name.middle,
		other: (await textBox(row.locator("[data-cell=secondary]"))).middle,
		portrait: avatar,
	};
};

for (const dir of ["ltr", "rtl"]) {
	test(`centers with the name in tall table rows in ${dir}`, async ({ colorScheme, page }) => {
		for (const width of ["26rem", "60rem"]) {
			await openUI(page, customers(width), colorScheme, dir);
			const label = await textBox(page.getByRole("columnheader", { name: "Customer" }));
			for (const { name: person } of people) {
				const row = page.getByRole("row", { name: person });
				const { avatar, gap, name, other, portrait } = await measure(row);
				expect(Math.abs(name - other), `${person} against the next cell`).toBeLessThanOrEqual(1);
				expect(Math.abs(avatar - other), `Avatar of ${person} against the next cell`).toBeLessThanOrEqual(1.5);
				expect(gap, `Space beside every line of ${person}`).toBeCloseTo(12, 0);
				expect(start(portrait, dir), "Avatar against the column label").toBeCloseTo(start(label, dir), 0);
				await expect(row.locator("[data-cell=primary]")).toHaveCSS("display", "table-cell");
			}
		}
	});

	test(`stays beside both lines in compact records in ${dir}`, async ({ colorScheme, page }) => {
		await openUI(page, customers("20rem", { compact: true }), colorScheme, dir);
		for (const { name: person } of people) {
			const { avatar, gap, name, other } = await measure(page.getByRole("row", { name: person }));
			expect(avatar, `Avatar of ${person} below the middle of the name`).toBeGreaterThan(name);
			expect(avatar, `Avatar of ${person} above the middle of the details`).toBeLessThan(other);
			expect(gap, `Space beside every line of ${person}`).toBeCloseTo(12, 0);
		}
	});

	test(`leaves no space in a table when hidden in ${dir}`, async ({ colorScheme, page }) => {
		const styles = ".baui-avatar{display:none} [data-cell=primary]{--baui-cell-avatar:0rem}";
		for (const width of ["26rem", "60rem"]) {
			for (const outside of ["", styles]) {
				const table = customers(width, { hidden: outside === "" });
				await openUI(page, h("div", null, h("style", null, outside), table), colorScheme, dir);
				const label = await textBox(page.getByRole("columnheader", { name: "Customer" }));
				for (const { name: person } of people) {
					const row = page.getByRole("row", { name: person });
					await expect(row.locator(".baui-avatar")).toBeHidden();
					const name = await textBox(row.locator("[data-cell=primary]"));
					expect(start(name, dir), `${person} against the column label`).toBeCloseTo(start(label, dir), 0);
				}
			}
		}
	});
}
