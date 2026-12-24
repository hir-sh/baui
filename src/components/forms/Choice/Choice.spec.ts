import { activate } from "@e2e/activateChoice";
import { bounds } from "@e2e/bounds";
import { checkHoverFill } from "@e2e/checks";
import { contrast, distance, look } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { inkColor } from "@e2e/ink";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Badge from "@/components/data/Badge";
import Field from "@/components/forms/Field";
import Input from "@/components/forms/Input";
import Theme from "@/components/foundations/Theme";
import Panel from "@/components/layout/Panel";

import Choice from "./Choice";

test("hiding a control also hides its label and removes the row from tab order", async ({ colorScheme, page }) => {
	const hidden = h(Choice, { type: "checkbox", label: "Internal details", hidden: true });
	const visible = h(Choice, { type: "checkbox", label: "Public details" });
	await openUI(page, h("form", null, hidden, visible), colorScheme);
	await expect(page.getByText("Internal details")).toBeHidden();
	await page.keyboard.press("Tab");
	await expect(page.getByRole("checkbox", { name: "Public details" })).toBeFocused();
});

// Gaps from the row's edges to its control, and from its start edge to the nearest content.
const insets = (row: HTMLElement) => {
	const edge = row.getBoundingClientRect();
	const control = row.querySelector("input")?.getBoundingClientRect() ?? edge;
	const rtl = getComputedStyle(row).direction === "rtl";
	const starts = [...row.children].map((part) => {
		const box = part.getBoundingClientRect();
		return rtl ? edge.right - box.right : box.left - edge.left;
	});
	return {
		start: Math.min(...starts),
		side: Math.min(control.left - edge.left, edge.right - control.right),
		top: control.top - edge.top,
		bottom: edge.bottom - control.bottom,
	};
};

test("a row starts where the text starts, and its fill and press area cover the note", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	const note = h("span", null, "One email per order. ", h("a", { href: "#terms" }, "Terms"));
	const review = h(Choice, { type: "checkbox", label: "Ask for a review", description: note });
	await openUI(page, h(Panel, null, h("p", null, "Emails"), review), colorScheme);
	const box = page.getByRole("checkbox", { name: "Ask for a review" });
	expect((await bounds(box)).left).toBeCloseTo((await bounds(page.getByText("Emails"))).left, 0);
	await checkHoverFill(page.locator(".baui-choice-field"));
	// The label lies over the note, so the press goes to the place and not to the note's own element.
	const { bottom, left } = await bounds(page.getByText("One email per order."));
	await page.mouse.click(left + 4, bottom - 4);
	await expect(box).toBeChecked();
	await activate(page.getByRole("link", { name: "Terms" }), hasTouch);
	await expect(page).toHaveURL(/#terms$/u);
	await expect(box).toBeChecked();
	// Nothing covers the box, so tests of an app can press it too.
	await activate(box, hasTouch);
	await expect(box).not.toBeChecked();
	// A touch shows for a moment longer. The scan after the test reads the row at rest.
	await expect(page.locator(".baui-choice-field:active")).toHaveCount(0);
});

test("the hover fill frames each control and its label evenly in both directions", async ({ colorScheme, page }) => {
	const copy = { ltr: { lang: "en", label: "Weekly report" }, rtl: { lang: "ar", label: "تقرير أسبوعي" } };
	const rows = (["ltr", "rtl"] as const).flatMap((dir) =>
		(["checkbox", "radio", "switch"] as const).map((type) =>
			h(Choice, { ...copy[dir], dir, key: `${dir}-${type}`, name: `${dir}-${type}`, type }),
		),
	);
	await openUI(page, h("form", null, rows), colorScheme);
	for (const row of await page.locator("label.baui-choice").all()) {
		const { bottom, side, start, top } = await row.evaluate(insets);
		expect(top, "Space above the control").toBeGreaterThanOrEqual(8);
		expect(bottom).toBeCloseTo(top, 0);
		expect(side, "Space beside the control").toBeCloseTo(top, 0);
		expect(start, "Space before the first part of the row").toBeCloseTo(top, 0);
		await checkHoverFill(row);
	}
});

const kinds = ["checkbox", "radio", "switch"] as const;
const wrong = { "aria-invalid": true };
const states = { Off: {}, On: { defaultChecked: true }, Wrong: wrong, "Wrong on": { ...wrong, defaultChecked: true } };

// The strongest color on a control's outer 2px, and the row right beside it.
const outline = async (control: Locator) => {
	const { height, left, top } = await bounds(control);
	const [page, y] = [control.page(), top + height / 2];
	return { edge: await inkColor(page, { size: 4, x: left, y }), row: await painted(page, left - 3, y) };
};

const fill = (element: Element) => getComputedStyle(element).backgroundColor;

// The fills of a control and its row on hover and on a press. Touch screens have no hover fill.
const fills = async (control: Locator) => {
	const page = control.page();
	const row = page.locator("label.baui-choice", { has: control });
	const read = async () => [await control.evaluate(fill), await row.evaluate(fill)];
	await row.hover();
	const hovered = await read();
	await page.mouse.down();
	const pressed = await read();
	await page.mouse.up();
	return (await page.evaluate(() => matchMedia("(hover: hover)").matches)) ? [hovered, pressed] : [pressed];
};

const readLook = (input: Element) => {
	const [box, mark] = [getComputedStyle(input), getComputedStyle(input, "::before")];
	const label = getComputedStyle(input.closest("label") ?? input).color;
	return [label, box.appearance, box.background, box.borderColor, box.boxShadow, mark.background, mark.scale].join(
		" | ",
	);
};

// A row with its own theme has no fill of its own, so it still sits on the panel.
const rows: Record<string, object> = {
	"": {},
	" in a row with its own theme": { labelProps: { "data-theme": "light" } },
};

test.describe("on a hero panel", () => {
	// A thin line shows its full color only with more device pixels.
	test.use({ deviceScaleFactor: 3 });

	for (const [type, where] of kinds.flatMap((kind) => Object.keys(rows).map((row) => [kind, row] as const))) {
		test(`a ${type}${where} stands out at rest and on hover, on or off`, async ({ page }) => {
			await page.emulateMedia({ reducedMotion: "reduce" });
			const choices = Object.entries(states).map(([label, props]) =>
				h(Choice, { ...props, ...rows[where], key: label, label, name: label, type }),
			);
			const disabled = h(Choice, { ...rows[where], disabled: true, label: "Disabled", type });
			for (const theme of ["dark", "light"]) {
				await openUI(page, h(Panel, { variant: "hero" }, choices, disabled), theme);
				const control = (name: string) => page.getByLabel(name, { exact: true });
				for (const name of Object.keys(states)) {
					const ink = async () =>
						page.getByText(name, { exact: true }).evaluate((text) => getComputedStyle(text).color);
					const rest = await outline(control(name));
					expect(contrast(rest.edge, rest.row), `${name}, ${theme}`).toBeGreaterThanOrEqual(3);
					expect(contrast(await ink(), rest.row), `${name}, label, ${theme}`).toBeGreaterThanOrEqual(4.5);
					await control(name).hover();
					const hover = await outline(control(name));
					expect(contrast(hover.edge, hover.row), `${name} on hover, ${theme}`).toBeGreaterThanOrEqual(3);
					expect(
						contrast(await ink(), hover.row),
						`${name}, label on hover, ${theme}`,
					).toBeGreaterThanOrEqual(4.5);
				}
				const [off, faded] = [await outline(control("Off")), await outline(control("Disabled"))];
				expect(contrast(faded.edge, faded.row), theme).toBeLessThan(contrast(off.edge, off.row));
			}
		});
	}

	test("a theme inside keeps the colors that its controls have outside", async ({ page }) => {
		const choices = kinds.flatMap((type) =>
			Object.entries({ ...states, Disabled: { ...wrong, disabled: true } }).map(([label, props]) =>
				h(Choice, { ...props, key: type + label, label, name: type + label, type }),
			),
		);
		// The last page is light throughout, because axe misreads dark themes in forced colors.
		for (const [mode, theme] of [
			["light", "dark"],
			["dark", "light"],
			["light", "light"],
		] as const) {
			const card = h(Theme, { mode }, h(Panel, null, choices));
			await openUI(page, h("div", null, h(Panel, { variant: "hero" }, card), h("form", null, card)), theme);
			const inputs = await page.locator("input").all();
			const looks = await Promise.all(inputs.map((input) => input.evaluate(readLook)));
			expect(looks.slice(0, looks.length / 2), mode).toEqual(looks.slice(looks.length / 2));
		}
	});
});

// Forced colors replace these colors, so the tests turn them off until the final checks.
test.describe("on a hero panel without forced colors", () => {
	test.use({ deviceScaleFactor: 3 });

	test.beforeEach(({ page }) => page.emulateMedia({ forcedColors: "none", reducedMotion: "reduce" }));

	test.afterEach(({ forcedColors, page }) => page.emulateMedia({ forcedColors }));

	for (const type of kinds) {
		test(`a ${type} shows its error in its outline, and an empty one takes its row's fill`, async ({ page }) => {
			const choices = Object.entries(states).map(([label, props]) =>
				h(Choice, { ...props, key: label, label, name: label, type }),
			);
			for (const theme of ["dark", "light"]) {
				await openUI(page, h(Panel, { variant: "hero" }, choices), theme);
				const control = (name: string) => page.getByLabel(name, { exact: true });
				const edge = async (name: string) => (await outline(control(name))).edge;
				expect(distance(await edge("Wrong"), await edge("Off")), theme).toBeGreaterThan(48);
				expect(distance(await edge("Wrong on"), await edge("On")), theme).toBeGreaterThan(48);
				for (const [box, row] of await fills(control("Off"))) {
					expect(box, theme).toBe(row);
				}
			}
		});
	}

	test("error text is red again in a theme inside, and a red badge in a label stays red", async ({ page }) => {
		const status = h("span", null, "Backup ", h(Badge, { tone: "danger" }, "Failed"));
		const input = { children: (control: object) => h(Input, control), error: "Add a title.", required: true };
		// FileUpload lists files only after someone picks them, so this is its markup.
		const upload = h(
			"div",
			{ className: "baui-upload" },
			h("small", { className: "baui-upload-error" }, "Too big"),
		);
		const parts = [
			h(Field, { ...input, key: "field", label: "Title" }),
			h(Choice, { error: "Choose one.", key: "choice", label: status, type: "checkbox" }),
		];
		const card = h(Theme, { mode: "light" }, h(Panel, null, parts, upload));
		await openUI(page, [h(Panel, { key: "hero", variant: "hero" }, parts, upload, card), card], "light");
		const colors = (selector: string) =>
			page.locator(selector).evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).color));
		for (const name of ["[role=alert]", ".baui-field-required", ".baui-upload-error"]) {
			// The parts right on the hero panel come first, then as many in the theme inside, then those outside.
			const all = await colors(name);
			const count = all.length / 3;
			expect(all.slice(count, 2 * count), name).toEqual(all.slice(2 * count));
			expect(all[0], name).not.toBe(all.at(-1));
		}
		expect(new Set(await colors(".baui-badge")).size).toBe(1);
	});

	test("the label of an invalid choice keeps the ink, and only the edge of its box turns red", async ({ page }) => {
		const choices = ["right", "wrong"].map((label) =>
			h(Choice, { "aria-invalid": label === "wrong", key: label, label, type: "checkbox" }),
		);
		for (const variant of ["default", "hero"] as const) {
			await openUI(page, h(Panel, { variant }, choices), "light");
			const [valid, invalid] = [page.getByLabel("right"), page.getByLabel("wrong")];
			const ink = async (box: Locator) => (await look(page.locator("label", { has: box }))).inks;
			expect(await ink(invalid), variant).toEqual(await ink(valid));
			expect(distance((await outline(invalid)).edge, (await outline(valid)).edge), variant).toBeGreaterThan(48);
		}
	});
});
