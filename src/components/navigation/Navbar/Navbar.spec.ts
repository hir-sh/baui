import { bounds, settle } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Shell from "@/components/layout/Shell";
import NavbarLink from "@/components/navigation/NavbarLink";

import Navbar from "./Navbar";

const dot = h("svg", { viewBox: "0 0 24 24" }, h("circle", { cx: 12, cy: 12, r: 8, fill: "currentColor" }));
const destinations = ["Overview", "Analytics", "Orders", "Products"].map((name) =>
	h(
		NavbarLink,
		{
			key: name,
			href: `#${name}`,
			active: name === "Orders",
			icon: dot,
		},
		name,
	),
);

test("automatic navigation docks on phones and moves into the header on larger screens", async ({
	colorScheme,
	page,
	viewport,
}) => {
	await openUI(page, h(Navbar, { "aria-label": "Shop" }, destinations), colorScheme);
	const bar = page.getByRole("navigation");
	const phone = (viewport?.width ?? 0) < 624;
	await expect(bar).toHaveCSS("position", phone ? "fixed" : "static");
	await expect(bar).toHaveCSS("height", phone ? "70px" : "60px");
	const selected = bar.getByRole("link", { name: "Orders" });
	await checkTarget(selected);
	const icon = await bounds(selected.locator("[aria-hidden]"));
	const label = await bounds(selected.getByText("Orders"));
	expect(icon.bottom <= label.top).toBe(phone);
	expect(icon.right <= label.left).toBe(!phone);
	await expect(selected).toHaveAttribute("aria-current", "page");
});

test("the phone dock stays concentric with its link pills on one row and when they wrap", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 375, height: 667 });
	await openUI(page, h(Navbar, { "aria-label": "Shop" }, destinations), colorScheme);
	const dock = page.locator(".baui-navbar-links");
	const first = page.getByRole("link", { name: "Overview" });
	const last = page.getByRole("link", { name: "Products" });
	const measure = async () => {
		const outer = await bounds(dock);
		const pill = await bounds(first);
		const radius = await dock.evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius));
		return { expected: pill.top - outer.top + pill.height / 2, radius, rows: (await bounds(last)).top > pill.top };
	};
	const row = await measure();
	expect(row.rows).toBe(false);
	expect(row.radius).toBeCloseTo(row.expected, 0);
	await page.addStyleTag({ content: "html { font-size: 32px }" });
	const wrapped = await measure();
	expect(wrapped.rows).toBe(true);
	expect(wrapped.radius).toBeCloseTo(wrapped.expected, 0);
});

test("sticky navigation stays above a linked section after a jump", async ({ colorScheme, page }) => {
	const nav = h(Navbar, { position: "sticky", "aria-label": "Store" }, destinations);
	const block = { style: { minHeight: "110vh" } };
	await openUI(
		page,
		h(Shell, null, nav, h("div", block), h("h2", { ...block, id: "Orders" }, "Orders")),
		colorScheme,
	);
	await page.getByRole("link", { name: "Orders" }).press("Enter");
	await expect(page).toHaveURL(/#Orders$/u);
	const bar = page.getByRole("navigation");
	await expect(bar).toBeInViewport({ ratio: 1 });
	const bottom = await bar.evaluate((el) => el.getBoundingClientRect().bottom);
	const top = await page.locator("#Orders").evaluate((el) => el.getBoundingClientRect().top);
	expect(top).toBeGreaterThan(bottom);
});

test("sticky navigation scrolls each focused label into view at 200% text size", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await openUI(
		page,
		h(Shell, null, h(Navbar, { position: "sticky", "aria-label": "Store" }, destinations)),
		colorScheme,
	);
	await page.addStyleTag({ content: "html { font-size: 32px } main.baui { padding:0 }" });
	// Start on the first link since Firefox tabs to the scroll container first.
	await page.getByRole("link", { name: "Overview" }).focus();
	for (const link of await page.getByRole("link").all()) {
		await expect(link).toBeFocused();
		await expect(link.locator("span:last-child")).toBeInViewport({ ratio: 1 });
		await page.keyboard.press("Tab");
	}
});

for (const position of ["auto", "bottom"] as const) {
	test(`${position} navigation leaves Save reachable at 200% text size`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await openUI(
			page,
			h(
				"div",
				null,
				h(Navbar, { "aria-label": "Shop", position }, destinations),
				h("div", { style: { height: "100vh" } }),
				h("button", { style: { width: "100%" } }, "Save"),
			),
			colorScheme,
		);
		await page.addStyleTag({
			content: `html { font-size: 32px; scroll-padding-block-end: 6.25rem }
				main.baui { padding-block-end: 6.25rem }`,
		});
		await page.evaluate(() => {
			window.scrollTo(0, document.documentElement.scrollHeight);
		});
		const links = page.getByRole("link");
		await expect(links).toHaveCount(4);
		for (const link of await links.all()) {
			await checkTarget(link);
			await expect(link).toBeInViewport({ ratio: 1 });
		}
		const save = page.getByRole("button", { name: "Save" });
		const covered = await links.or(save).evaluateAll((controls) =>
			controls
				.filter((control) => {
					const { bottom, left, right, top } = control.getBoundingClientRect();
					return !control.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
				})
				.map((control) => control.textContent),
		);
		expect(covered).toEqual([]);
		await save.click();
	});
}

const brand = h("span", null, h("svg", { "aria-hidden": true, viewBox: "0 0 24 24" }), h("span", null, "Studio"));
const inbox = h(NavbarLink, { count: 2, countLabel: "2 unread", href: "#inbox", icon: dot }, "Inbox");

const layouts = {
	dock: { count: "absolute", footer: false, position: "fixed" },
	rail: { count: "absolute", footer: false, position: "sticky" },
	sidebar: { count: "static", footer: true, position: "sticky" },
} as const;
const layoutAt = (width = 0) => {
	if (width < 624) {
		return "dock";
	}
	return width < 1216 ? "rail" : "sidebar";
};

test("an automatic sidebar docks on phones, keeps icons on tablets and labels on desktops", async ({
	colorScheme,
	page,
	viewport,
}) => {
	const layout = layoutAt(viewport?.width);
	const expected = layouts[layout];
	const nav = h(
		Navbar,
		{ "aria-label": "Studio", brand, footer: h("p", null, "All agents running"), position: "auto-sidebar" },
		destinations,
		inbox,
	);
	await openUI(page, h(Shell, null, nav, h("section", null, h("h2", null, "Today"))), colorScheme);
	const bar = page.getByRole("navigation");
	const link = bar.getByRole("link", { name: "Inbox 2 unread" });
	await checkTarget(link);
	await expect(bar).toHaveCSS("position", expected.position);
	await expect(link.locator(".baui-navbar-count")).toHaveCSS("position", expected.count);
	await expect(page.getByText("All agents running")).toBeVisible({ visible: expected.footer });
	const side = await bounds(bar);
	const content = await bounds(page.getByRole("heading", { name: "Today" }));
	expect(content.left >= side.right).toBe(layout !== "dock");
	expect(side.width === 108).toBe(layout === "rail");
	// In a Shell the sidebar runs from the top of the window to its end.
	expect(side.height === viewport?.height).toBe(layout !== "dock");
});

test("the button at the end of the dock looks like a link and stays in view at 200% text", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 700 });
	await page.emulateMedia({ forcedColors: "none" });
	const more = { label: "More", target: "pages-panel" };
	const links = ["Overview", "Orders", "Customers", "Products"].map((name) =>
		h(NavbarLink, { count: 3, countLabel: "3 new", href: `/${name}`, icon: dot, key: name }, name),
	);
	await openUI(page, h(Navbar, { "aria-label": "Shop", more }, links), colorScheme);
	const button = page.getByRole("button", { name: "More" });
	const shape = (element: Element) => {
		const { borderTopLeftRadius, color, fontSize, fontWeight } = getComputedStyle(element);
		return { borderTopLeftRadius, color, fontSize, fontWeight };
	};
	expect(await button.evaluate(shape)).toEqual(await page.getByRole("link", { name: "Products" }).evaluate(shape));
	for (const size of ["150%", "200%"]) {
		await page.addStyleTag({ content: `html { font-size: ${size} }` });
		const dock = await bounds(page.locator(".baui-navbar-links"));
		const { bottom, right, top } = await bounds(button);
		expect(right, size).toBeLessThanOrEqual(dock.right);
		expect(top, size).toBeGreaterThanOrEqual(dock.top);
		expect(bottom, size).toBeLessThanOrEqual(dock.bottom);
		await expect(button).toBeInViewport({ ratio: 1 });
	}
	await page.getByRole("link", { name: "Products" }).focus();
	const reached = await bounds(page.getByText("Products", { exact: true }));
	expect(reached.right).toBeLessThanOrEqual((await bounds(button)).left + 1);
});

test("five links keep one row and whole words, and the current page comes into view", async ({ colorScheme, page }) => {
	const links = ["Today", "Calendar", "Orders", "Stats", "Account"].map((name) =>
		h(NavbarLink, { count: 4, href: `/${name}`, icon: dot, key: name }, name),
	);
	await openUI(page, h(Shell, null, h(Navbar, { "aria-label": "Shop" }, links)), colorScheme);
	const bar = page.locator(".baui-navbar-links");
	const [first, current] = [page.getByRole("link").first(), page.getByRole("link", { name: "Account" })];
	for (const [width, size] of [
		[320, "100%"],
		[390, "130%"],
		[320, "200%"],
	] as const) {
		await enlarge(page, width, size);
		expect((await bounds(first)).top, size).toBe((await bounds(current)).top);
		expect(await brokenWords(bar), size).toEqual([]);
		await checkTarget(first);
	}
	// Where an app opens a page, its link becomes the current one.
	await current.evaluate((link) => {
		link.setAttribute("aria-current", "page");
	});
	await expect(current).toBeInViewport({ ratio: 1 });
	// While the current link still comes into view, the row would snap back to it.
	await settle(page);
	await first.focus();
	await expect(first).toBeInViewport({ ratio: 1 });
});
