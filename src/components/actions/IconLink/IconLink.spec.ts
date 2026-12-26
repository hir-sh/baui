import { bounds } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";

test("the icon stands in the middle of a square", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import IconLink from "./src/components/actions/IconLink";
		import Icon from "./src/components/foundations/Icon";
		render(h(IconLink, { "aria-label": "Your cart", href: "/cart" }, h(Icon, null, h("path", { d: "M5 12h14M12 5v14" }))));`,
		colorScheme,
	);
	const link = page.getByRole("link", { name: "Your cart" });
	await checkTarget(link);
	const [box, icon] = await Promise.all([bounds(link), bounds(link.locator("svg"))]);
	expect(box.width).toBeCloseTo(box.height, 0);
	expect(icon.left - box.left).toBeCloseTo(box.right - icon.right, 0);
	expect(icon.top - box.top).toBeCloseTo(box.bottom - icon.bottom, 0);
	await link.focus();
	await checkFocus(link);
	await checkState(page);
});
