import { bounds } from "@e2e/bounds";
import { brokenWords } from "@e2e/brokenWords";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Cluster from "@/components/layout/Cluster";
import Navbar from "@/components/navigation/Navbar";

import NavbarLink from "./NavbarLink";

test("sidebar icons keep a link name in the narrow rail", async ({ colorScheme, page }) => {
	const link = h(NavbarLink, { href: "#settings", icon: h("b", null, "S") }, "Settings");
	await openUI(page, h(Navbar, { position: "sidebar", "aria-label": "Account" }, link), colorScheme);
	const settings = page.getByRole("link", { name: "Settings" });
	await checkTarget(settings);
	await page.keyboard.press("Tab");
	await checkFocus(settings);
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/#settings$/u);
});

const mail = h("svg", { viewBox: "0 0 24 24" }, h("path", { d: "M4 6h16v12H4ZM4 7l8 6 8-6" }));

// Where the count sits: its distance after the label in reading direction, and how far their middles differ.
const place = async (link: Parameters<typeof bounds>[0], dir: string) => {
	const label = await bounds(link.locator("span:not([aria-hidden])").first());
	const count = await bounds(link.locator(".baui-navbar-count"));
	return {
		after: dir === "rtl" ? label.left - count.right : count.left - label.right,
		drop: Math.abs((label.top + label.bottom - count.top - count.bottom) / 2),
	};
};

test("in every phone dock only the current link has the full text color", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.emulateMedia({ forcedColors: "none" });
	const links = [
		h(NavbarLink, { active: true, href: "#overview", icon: mail, key: "overview" }, "Overview"),
		h(NavbarLink, { href: "#inbox", icon: mail, key: "inbox" }, "Inbox"),
	];
	for (const position of ["auto", "bottom", "auto-sidebar"] as const) {
		await openUI(page, h(Navbar, { "aria-label": "Store", position }, links), colorScheme);
		const colors = await page.getByRole("navigation").evaluate((nav) => {
			const probe = nav.appendChild(document.createElement("i"));
			const token = (name: string) => {
				probe.style.color = `var(${name})`;
				return getComputedStyle(probe).color;
			};
			const shown = Array.from(nav.querySelectorAll("a"), (link) => getComputedStyle(link).color);
			return { shown, expected: [token("--baui-ink"), token("--baui-mute")] };
		});
		expect(colors.shown, position).toEqual(colors.expected);
	}
});

// A bar at the top, with and without icons, and a dock whose links have no icon to carry the count.
for (const [position, icon] of [
	["top", mail],
	["sticky", null],
	["bottom", null],
] as const) {
	const bar = icon ? `${position} bar with icons` : `${position} bar`;

	test(`on phones the count stays on its label's line in a ${bar}`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width: 375, height: 667 });
		const links = [
			h(NavbarLink, { active: true, href: "#overview", icon, key: "overview" }, "Overview"),
			h(NavbarLink, { count: 12, href: "#inbox", icon, key: "inbox" }, "Inbox"),
			h(NavbarLink, { count: 128, href: "#analytics", icon, key: "analytics" }, "Analytics"),
			h(NavbarLink, { href: "#products", icon, key: "products" }, "Products"),
		];
		for (const dir of ["ltr", "rtl"]) {
			await openUI(page, h(Navbar, { "aria-label": "Store", position }, links), colorScheme, dir);
			for (const size of ["100%", "200%"]) {
				await page.addStyleTag({ content: `html { font-size: ${size} }` });
				for (const name of ["Inbox 12", "Analytics 128"]) {
					const link = page.getByRole("link", { name });
					const { after, drop } = await place(link, dir);
					expect(after, `${name}, ${dir} at ${size}`).toBeGreaterThan(0);
					expect(drop, `${name}, ${dir} at ${size}`).toBeLessThan(1);
					await checkTarget(link);
				}
			}
		}
	});
}

test("in a top bar counts leave the icons level, and wrapped labels stay inside its corners at 200% text", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 700 });
	const links = [
		h(NavbarLink, { active: true, href: "#overview", icon: mail, key: "overview" }, "Overview"),
		h(NavbarLink, { count: 12, href: "#inbox", icon: mail, key: "inbox" }, "Inbox"),
		h(NavbarLink, { count: 128, href: "#analytics", icon: mail, key: "analytics" }, "Analytics"),
		h(NavbarLink, { href: "#products", icon: mail, key: "products" }, "Products"),
	];
	await openUI(page, h(Navbar, { "aria-label": "Store", position: "top" }, links), colorScheme);
	const tops = await page
		.locator(".baui-navbar-link > [aria-hidden]")
		.evaluateAll((icons) => icons.map((icon) => icon.getBoundingClientRect().top));
	expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(0.5);
	await page.addStyleTag({ content: "html { font-size: 200% }" });
	// How far each label's lower corners reach past the bar's round corners, in CSS pixels.
	const past = await page.getByRole("navigation").evaluate((bar) => {
		const box = bar.getBoundingClientRect();
		const radius = Math.min(parseFloat(getComputedStyle(bar).borderEndStartRadius), box.height / 2);
		return [...bar.querySelectorAll(".baui-navbar-link > span:not([aria-hidden])")].map((label) => {
			const { bottom, left, right } = label.getBoundingClientRect();
			const across = Math.max(box.left + radius - left, right - box.right + radius, 0);
			const down = Math.max(bottom - box.bottom + radius, 0);
			return Math.hypot(across, down) - radius;
		});
	});
	expect(past.length).toBeGreaterThan(4);
	expect(Math.max(...past)).toBeLessThanOrEqual(0);
});

test("links that share a short top bar keep whole words", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 820, height: 700 });
	const long = "Donaudampfschifffahrtsgesellschaft".repeat(5);
	const links = [
		h(NavbarLink, { active: true, href: "#new", key: "new" }, "New"),
		h(NavbarLink, { href: "#audio", key: "audio" }, "Audio"),
		h(NavbarLink, { count: 2, href: "#cart", key: "cart" }, "Cart"),
	];
	const bar = (more: typeof links) =>
		h(Cluster, { justify: "between" }, "Store", h(Navbar, { "aria-label": "Store", position: "top" }, links, more));
	await openUI(page, bar([]), colorScheme);
	expect(await brokenWords(page.getByRole("navigation"))).toEqual([]);
	// A word wider than the bar breaks inside its own link.
	await openUI(page, bar([h(NavbarLink, { href: "#long", key: "long" }, long)]), colorScheme);
	expect(await brokenWords(page.getByRole("navigation"))).toEqual([long]);
	const [box, word] = await Promise.all([bounds(page.getByRole("navigation")), bounds(page.getByText(long))]);
	expect(word.right).toBeLessThanOrEqual(box.right);
});
