import { bounds } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Field from "@/components/forms/Field";

import Combobox from "./Combobox";

const picks = (page: Page) =>
	page.locator("form").evaluate((form: HTMLFormElement) => Array.from(new FormData(form).values()));

const options = [
	{ value: "c1", label: "Maya Bennett", description: "maya@example.com" },
	{ value: "c2", label: "Omar Haddad", description: "omar@example.com" },
	{ value: "c3", label: "Nadia Rahman", description: "Account closed", disabled: true },
];

test("a native select submits the same ids with scripts off and keeps validation and reset", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const one = h(Field, {
		label: "Customer",
		help: "Search by name",
		children: (props) => h(Combobox, { ...props, emptyLabel: "None", name: "customer", options, required: true }),
	});
	const many = h(Field, {
		label: "Team",
		children: (props) =>
			h(Combobox, {
				...props,
				defaultValue: ["c1"],
				emptyLabel: "None",
				multiple: true,
				name: "team",
				options,
				removeLabel: (label) => `Remove ${label}`,
			}),
	});
	const form = h("form", null, one, many, h("button", { type: "reset" }, "Reset"));
	for (const browser of [noScripts, page]) {
		await openUI(browser, form, colorScheme);
		const customer = browser.getByLabel("Customer");
		await expect(customer).toHaveAccessibleDescription("Search by name");
		await expect(browser.locator("select:invalid")).toHaveCount(1);
		await customer.selectOption("Omar Haddad, omar@example.com");
		await browser.getByLabel("Team").selectOption(["c1", "c2"]);
		await expect(browser.locator("form:valid")).toHaveCount(1);
		await expect(browser.locator("input:visible")).toHaveCount(0);
		await browser.getByRole("button").click();
		await expect(customer).toHaveValue("");
		await expect(browser.getByLabel("Team")).toHaveValues(["c1"]);
	}
});

// Render a form with these children once scripts load, as an app does.
const mountForm = (page: Page, colorScheme: string | null | undefined, children: string) =>
	mountUI(
		page,
		`import Drawer from "./src/components/feedback/Drawer";
		import Button from "./src/components/actions/Button";
		import Cluster from "./src/components/layout/Cluster";
		import Avatar from "./src/components/media/Avatar";
		import Combobox from "./src/components/forms/Combobox";
		import Field from "./src/components/forms/Field";
		import Select from "./src/components/forms/Select";
		const people = ${JSON.stringify(options)}.map((entry) =>
			({ ...entry, icon: h(Avatar, { alt: "", name: entry.label, size: "sm" }) }));
		const field = (label, props) => h(Field, { label, children: (control) => h(Combobox, { ...control, ...props }) });
		const labels = ["Sale", "New", "Gift"].map((label) => ({ value: label.toLowerCase(), label }));
		render(h("form", { "aria-label": "Order" }, ${children}, h("button", { type: "reset" }, "Reset")));`,
		colorScheme,
	);

test("people find an entry by keyboard, the form submits its id and a reset clears it", async ({
	colorScheme,
	page,
}) => {
	await mountForm(
		page,
		colorScheme,
		"field('Customer', { emptyLabel: 'No customers', name: 'customer', options: people, required: true })",
	);
	const customer = page.getByRole("combobox", { name: "Customer" });
	await expect(page.locator("input:invalid")).toHaveCount(1);
	await customer.focus();
	await page.keyboard.press("Alt+ArrowDown");
	const listed = page.getByRole("listbox", { name: "Customer" }).getByRole("option");
	await expect(listed).toHaveCount(3);
	// The pointer cannot pick a disabled entry.
	const closed = await bounds(listed.last());
	await page.mouse.click(closed.left + 20, closed.top + 20);
	await expect(customer).toHaveAttribute("aria-expanded", "true");
	await page.keyboard.type("OMAR@");
	await expect(listed).toHaveCount(1);
	await expect(listed).toHaveAttribute("data-active", "");
	await page.keyboard.press("Enter");
	await expect(customer).toHaveValue("Omar Haddad");
	await expect(page.getByRole("status")).toHaveText("Omar Haddad");
	await expect(page.locator("input:invalid")).toHaveCount(0);
	expect(await picks(page)).toEqual(["c2"]);
	await checkFocus(customer);
	await customer.fill("zzz");
	await expect(page.getByRole("status")).toHaveText("No customers");
	// Leaving the field puts the picked name back.
	await page.keyboard.press("Tab");
	await expect(customer).toHaveValue("Omar Haddad");
	await page.getByRole("button", { name: "Reset" }).click();
	await expect(customer).toHaveValue("");
	expect(await picks(page)).toEqual([""]);
});

test("several picks show as tags that people take back in a right-to-left field", async ({ colorScheme, page }) => {
	await mountForm(
		page,
		colorScheme,
		`h("div", { dir: "rtl" }, field('Labels', { defaultValue: ['sale'], dir: 'rtl', emptyLabel: 'No labels', multiple: true,
			name: 'label', options: labels, removeLabel: (label) => 'Remove ' + label }))`,
	);
	const field = page.getByRole("combobox", { name: "Labels" });
	await expect(field).toHaveAccessibleDescription("Sale");
	await field.click();
	const listbox = page.getByRole("listbox", { name: "Labels" });
	await listbox.getByRole("option", { name: "Gift" }).click();
	await listbox.getByRole("option", { name: "New" }).click();
	await expect(field).toBeFocused();
	expect(await picks(page)).toEqual(["sale", "gift", "new"]);
	await expect(page.getByRole("status")).toHaveText("Sale, Gift, and New");
	await page.keyboard.press("Escape");
	await expect(listbox).toBeHidden();
	const remove = (label: string) => page.getByRole("button", { name: `Remove ${label}` });
	await checkTarget(remove("Gift"), 24);
	// The first tag starts below the start of the field, which is on the right.
	const [box, tag] = [await bounds(field), await bounds(page.getByRole("listitem").first())];
	expect(Math.abs(box.right - tag.right)).toBeLessThan(1);
	expect(tag.top).toBeGreaterThan(box.bottom);
	await remove("Gift").click();
	await expect(remove("New")).toBeFocused();
	await field.focus();
	await page.keyboard.press("Backspace");
	expect(await picks(page)).toEqual(["sale"]);
});

test("earlier results stay while new ones load, with the message in view", async ({ colorScheme, page }) => {
	await mountForm(
		page,
		colorScheme,
		`field('Customer', { emptyLabel: 'None', filter: false, loading: true, loadingLabel: 'Loading customers', name: 'customer',
			options: Array.from({ length: 12 }, (_, index) => ({ value: String(index), label: 'Customer ' + index })) })`,
	);
	await page.getByRole("combobox", { name: "Customer" }).fill("c");
	await expect(page.getByRole("option")).toHaveCount(12);
	await expect(page.getByRole("status")).toHaveText("Loading customers");
	const message = page.locator(".baui-suggest-popup > p");
	// It reaches the lower edge, so no option shows below it.
	const edges = [await bounds(message), await bounds(page.getByRole("listbox"))].map(({ bottom }) => bottom);
	expect(Math.abs((edges[0] ?? 0) - (edges[1] ?? 0))).toBeLessThan(2);
	// The active option never hides behind the message.
	const active = page.locator("[data-active]");
	for (let step = 0; step < 7; step += 1) {
		await page.keyboard.press("ArrowDown");
	}
	await expect(active).toHaveText("Customer 6");
	expect((await bounds(active)).bottom).toBeLessThanOrEqual((await bounds(message)).top + 1);
});

test("the first and last option bring a heading and a disabled entry into view, which no key reaches", async ({
	colorScheme,
	page,
}) => {
	await mountForm(
		page,
		colorScheme,
		`field('Customer', { emptyLabel: 'None', name: 'customer', options: [{ label: 'Regulars',
			options: [...Array.from({ length: 12 }, (_, index) => ({ value: String(index), label: 'Customer ' + index })),
				{ value: 'closed', label: 'Nadia Rahman', description: 'Account closed', disabled: true }] }] })`,
	);
	const customer = page.getByRole("combobox", { name: "Customer" });
	await customer.press("ArrowUp");
	await expect(page.locator("[data-active]")).toHaveText("Customer 11");
	await expect(page.locator("[data-active]")).toBeInViewport({ ratio: 1 });
	await expect(page.getByText("Account closed")).toBeInViewport({ ratio: 1 });
	await customer.press("ArrowDown");
	await expect(page.locator("[data-active]")).toHaveText("Customer 0");
	await expect(page.getByText("Regulars")).toBeInViewport({ ratio: 1 });
});

test("the field is as tall as Select in a form and as the actions beside it in a row", async ({
	colorScheme,
	page,
}) => {
	await mountForm(
		page,
		colorScheme,
		`h(Field, { label: 'City', children: (control) => h(Select, { ...control, options: labels }) }),
		field('Customer', { emptyLabel: 'None', options: people }),
		h(Cluster, null, h(Combobox, { 'aria-label': 'Label', emptyLabel: 'None', options: labels }), h(Button, null, 'Add')),
		h('div', { style: { display: 'flex' } },
			h(Combobox, { 'aria-label': 'Owner', emptyLabel: 'None', options: people }), h(Button, null, 'Assign'))`,
	);
	const height = async (role: "button" | "combobox", name: string) =>
		(await bounds(page.getByRole(role, { name }))).height;
	expect(await height("combobox", "Customer")).toBeCloseTo(await height("combobox", "City"), 1);
	expect(await height("combobox", "Label")).toBeCloseTo(await height("button", "Add"), 1);
	expect(await height("combobox", "Owner")).toBeCloseTo(await height("button", "Assign"), 1);
});

test("in a drawer the list shows whole rows with a check for the pick, and Escape closes it first", async ({
	colorScheme,
	page,
}) => {
	await mountForm(
		page,
		colorScheme,
		`h(Drawer, { closeLabel: 'Close', open: true, title: 'New order' },
			field('Customer', { defaultValue: 'c1', emptyLabel: 'None', name: 'customer', options: people }))`,
	);
	const customer = page.getByRole("combobox", { name: "Customer" });
	await customer.click();
	await expect(page.getByRole("listbox")).toBeInViewport({ ratio: 1 });
	const maya = page.getByRole("option", { name: "Maya Bennett" });
	const omar = page.getByRole("option", { name: "Omar Haddad" });
	await checkTarget(omar);
	await expect(maya).toHaveAttribute("aria-selected", "true");
	await expect(maya.locator(".baui-icon")).toBeVisible();
	await expect(omar.locator(".baui-icon")).toBeHidden();
	const [name, email] = [await bounds(omar.getByText("Omar Haddad")), await bounds(omar.locator("small"))];
	const avatar = await bounds(omar.locator(".baui-avatar"));
	expect(email.left).toBeGreaterThan(avatar.right);
	expect(email.bottom).toBeLessThanOrEqual(name.bottom + 1);
	await page.keyboard.press("Escape");
	await expect(customer).toHaveAttribute("aria-expanded", "false");
	await expect(page.getByRole("dialog")).toBeVisible();
	// The list stays open for the scan that follows every test.
	await customer.press("ArrowDown");
	await expect(maya).toBeVisible();
});
