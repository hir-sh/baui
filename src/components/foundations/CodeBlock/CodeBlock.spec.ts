import { bounds } from "@e2e/bounds";
import { contrast } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import CopyButton from "@/components/actions/CopyButton";
import Panel from "@/components/layout/Panel";
import { tones } from "@/shared/tones";

import CodeBlock from "./CodeBlock";

const long = `curl https://forma.example/api/orders?state=new --header "Accept: ${"application/json, ".repeat(12)}"`;
const copy = h(CopyButton, { children: "Copy", copiedLabel: "Copied", failedLabel: "Not copied", value: long });
const block = (props: object = {}) => h(CodeBlock, { actions: copy, children: long, title: "Command", ...props });

for (const dir of ["ltr", "rtl"]) {
	test(`a long line scrolls with the arrow keys inside the block in ${dir}`, async ({ colorScheme, page }) => {
		await openUI(page, h(Panel, { "aria-label": "Panel" }, block()), colorScheme, dir);
		const code = page.getByRole("region", { name: "Command" });
		const scrolled = () => code.evaluate((element) => element.scrollLeft);
		expect(await scrolled()).toBe(0);
		await expect(code).toHaveCSS("direction", "ltr");
		await code.focus();
		await page.keyboard.press("ArrowRight");
		await expect.poll(scrolled).toBeGreaterThan(0);
		await expect(code).toHaveCSS("outline-style", "solid");
		await expect(code).toHaveCSS("mask-image", "none");
		const [figure, panel] = [
			await bounds(page.getByRole("figure")),
			await bounds(page.getByRole("region", { name: "Panel" })),
		];
		expect(figure.left).toBeGreaterThan(panel.left);
		expect(figure.right).toBeLessThan(panel.right);
	});
}

test("the title and the button share a line, and the code starts below both", async ({ colorScheme, page }) => {
	await openUI(page, h("div", null, block(), block({ actions: undefined, title: "Plain" })), colorScheme);
	const middle = ({ height, top }: { height: number; top: number }) => top + height / 2;
	const title = await bounds(page.getByText("Command", { exact: true }));
	const code = await bounds(page.getByRole("region", { name: "Command" }));
	expect(code.top).toBeGreaterThanOrEqual(title.bottom);
	// The server renders the button hidden, so show it.
	const button = page.getByRole("button", { includeHidden: true, name: "Copy" });
	await button.evaluate((element) => {
		element.removeAttribute("hidden");
	});
	const [text, control] = await Promise.all([
		page.getByText("Command", { exact: true }).evaluate((element) => {
			const range = document.createRange();
			range.selectNodeContents(element);
			const { height, top } = range.getBoundingClientRect();
			return { height, top };
		}),
		bounds(button),
	]);
	expect(middle(text)).toBeCloseTo(middle(control), 0);
	const heights = [title, await bounds(page.getByText("Plain", { exact: true }))].map(({ height }) => height);
	expect(heights[1]).toBeCloseTo(heights[0] ?? 0, 0);
});

test("the colors of a highlighter are readable on every ground of a block", async ({ colorScheme, page }) => {
	const words = tones.map((tone) => h("span", { "data-tone": tone, key: tone }, `${tone} `));
	const colored = (label: string) => h(CodeBlock, { "aria-label": label, children: words });
	const panel = h(Panel, { "aria-label": "Panel" }, colored("On a panel"));
	await openUI(page, h("div", null, colored("On the page"), panel), colorScheme);
	for (const word of await page.locator("[data-tone]").all()) {
		const { fill, ink } = await word.evaluate((element) => {
			const ground = element.closest("figure") ?? element;
			return { fill: getComputedStyle(ground).backgroundColor, ink: getComputedStyle(element).color };
		});
		expect(contrast(ink, fill), await word.innerText()).toBeGreaterThanOrEqual(4.5);
	}
});

test("without scripts the code shows and the copy button does not", async ({ colorScheme, noScripts, page }) => {
	for (const target of [noScripts, page]) {
		await openUI(target, block(), colorScheme);
		await expect(target.getByRole("region", { name: "Command" })).toContainText("/api/orders?state=new");
		await expect(target.getByRole("button")).toHaveCount(0);
	}
});
