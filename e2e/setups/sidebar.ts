import type { Page } from "@playwright/test";
import { type ComponentProps, createElement as h } from "react";

import Sidebar from "@/components/navigation/Sidebar";
import SidebarGroup from "@/components/navigation/SidebarGroup";
import SidebarLink from "@/components/navigation/SidebarLink";

import { mountUI } from "../mount.ts";

type Start = Pick<ComponentProps<typeof Sidebar>, "defaultCollapsed">;

export const names = { "aria-label": "Store", closeLabel: "Close menu", menuLabel: "Menu" };

export const panel = (page: Page) => page.locator(".baui-sidebar-panel");
export const summary = (page: Page, label: string) => page.locator("summary", { hasText: label });

// The same sidebar as markup for pages without React, and as code for pages that run it. The markup can start with
// the current page's group open.
export const markup = (start: Start = {}, open = false) => {
	const icon = h("svg", { viewBox: "0 0 24 24" }, h("circle", { cx: 12, cy: 12, r: 8 }));
	return h(
		Sidebar,
		{ ...names, ...start },
		h(SidebarLink, { href: "#home", icon }, "Home"),
		h(SidebarGroup, { icon, label: "Orders", open }, h(SidebarLink, { active: true, href: "#returns" }, "Returns")),
		h(SidebarGroup, { icon, label: "Products" }, h(SidebarLink, { href: "#catalog" }, "Catalog")),
	);
};
export const mount = async (
	page: Page,
	colorScheme: string | null | undefined,
	start: Start = {},
	dir: "ltr" | "rtl" = "ltr",
) =>
	mountUI(
		page,
		`import Sidebar from "./src/components/navigation/Sidebar";
		import SidebarGroup from "./src/components/navigation/SidebarGroup";
		import SidebarLink from "./src/components/navigation/SidebarLink";
		const icon = h("svg", { viewBox: "0 0 24 24" }, h("circle", { cx: 12, cy: 12, r: 8 }));
		render(h("div", { dir: ${JSON.stringify(dir)} }, h(Sidebar, ${JSON.stringify({ ...names, ...start })},
			h(SidebarLink, { href: "#home", icon }, "Home"),
			h(SidebarGroup, { icon, label: "Orders" }, h(SidebarLink, { active: true, href: "#returns" }, "Returns")),
			h(SidebarGroup, { icon, label: "Products" }, h(SidebarLink, { href: "#catalog" }, "Catalog")))));`,
		colorScheme,
	);
