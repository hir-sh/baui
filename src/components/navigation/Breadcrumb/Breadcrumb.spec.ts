import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import BreadcrumbItem from "@/components/navigation/BreadcrumbItem";

import Breadcrumb from "./Breadcrumb";

test("a long right-to-left trail wraps and retains the current page", async ({ colorScheme, page }) => {
	const trail = h(
		Breadcrumb,
		{ dir: "rtl", lang: "ar", "aria-label": "المسار" },
		h(BreadcrumbItem, null, h("a", { href: "#home" }, "الصفحة الرئيسية")),
		h(BreadcrumbItem, { active: true }, "تقرير المبيعات الأسبوعية لجميع الفروع في المنطقة الشمالية"),
	);
	await openUI(page, trail, colorScheme);
	const path = page.getByRole("navigation", { name: "المسار" });
	await expect(path).toHaveCSS("direction", "rtl");
	await expect(path.getByRole("listitem").last()).toHaveAttribute("aria-current", "page");
});
