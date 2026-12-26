import { activate } from "@e2e/activateChoice";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";

test("marks the part people scrolled or jumped to", async ({ colorScheme, hasTouch, page }) => {
	await mountUI(
		page,
		`import TableOfContents from "./src/components/reading/TableOfContents";
		const parts = ["start", "label", "money"];
		const items = parts.map((id) => ({ href: "#" + id, label: "Part " + id }));
		render(h("div", null, h(TableOfContents, { "aria-label": "On this page", items }),
			parts.map((id) => h("section", { key: id, style: { blockSize: id === "money" ? 200 : 1200 } }, h("h2", { id }, id)))));`,
		colorScheme,
	);
	const link = (name: string) => page.getByRole("link", { name: `Part ${name}` });
	await checkTarget(link("label"));
	await expect(link("start")).toHaveAttribute("aria-current", "location");
	await activate(link("label"), hasTouch);
	await expect(link("label")).toHaveAttribute("aria-current", "location");
	await expect(link("start")).not.toHaveAttribute("aria-current");
	await page.evaluate(() => {
		window.scrollTo(0, document.documentElement.scrollHeight);
	});
	await expect(link("money"), "The last part is too short to reach the top").toHaveAttribute(
		"aria-current",
		"location",
	);
});
