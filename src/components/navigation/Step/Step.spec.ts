import { checkFocus, checkTarget } from "@e2e/checks";
import { forcedEdges } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Stepper from "@/components/navigation/Stepper";

import Step from "./Step";

// How many color values clearly differ between two pictures.
const differences = (page: Page, pictures: Buffer[]) =>
	page.evaluate(
		async (sources) => {
			const canvas = document.createElement("canvas");
			const context = canvas.getContext("2d");
			for (const [index, source] of sources.entries()) {
				const image = new Image();
				image.src = `data:image/png;base64,${source}`;
				await image.decode();
				if (index === 0) {
					[canvas.width, canvas.height] = [image.width, image.height];
				} else if (context) {
					context.globalCompositeOperation = "difference";
				}
				context?.drawImage(image, 0, 0);
			}
			const colors = context?.getImageData(0, 0, canvas.width, canvas.height).data ?? new Uint8ClampedArray();
			return colors.filter((value, index) => index % 4 !== 3 && value > 40).length;
		},
		pictures.map((picture) => picture.toString("base64")),
	);

// No API returns the text of a CSS counter. Write the expected number into each mark instead, with the browser's own
// format for the nearest language or a given one, and compare the pictures before and after.
const wrongNumbers = async (page: Page, name: string, numbers: number[], language?: string) => {
	const list = page.getByRole("list", { name, exact: true });
	const marks = list.locator(".baui-step-mark");
	await expect(marks).toHaveCount(numbers.length);
	// Only the digits count here. The ring around them can shift by a shade when a mark is painted again.
	await page.addStyleTag({ content: ".baui-step-mark { border-color: transparent !important }" });
	const painted = await list.screenshot();
	await marks.evaluateAll(
		(nodes, { given, values }) => {
			for (const [index, mark] of nodes.entries()) {
				const lang = given ?? mark.closest("[lang]")?.getAttribute("lang") ?? undefined;
				mark.textContent = new Intl.NumberFormat(lang).format(values[index] ?? 0);
			}
		},
		{ given: language, values: numbers },
	);
	return differences(page, [painted, await list.screenshot()]);
};

test("a previous step can be revisited while the current one is marked", async ({ colorScheme, page }) => {
	const back = h(Step, null, h("a", { href: "#start" }, "Start"));
	await openUI(page, h(Stepper, { "aria-label": "Setup" }, back, h(Step, { active: true }, "Review")), colorScheme);
	const link = page.getByRole("link", { name: "Start" });
	await page.keyboard.press("Tab");
	await checkFocus(link);
	await checkTarget(link);
	await expect(page.getByRole("listitem").last()).toHaveAttribute("aria-current", "step");
});

// Every country with its own Arabic locale. Some write Western digits, such as Morocco and the Emirates.
const countries = "AE BH DJ DZ EG EH ER IL IQ JO KM KW LB LY MA MR OM PS QA SA SD SO SS SY TD TN YE".split(" ");
const languages = {
	Arabic: ["AR-eg", ...countries.map((country) => `ar-${country}`)],
	"other scripts": [
		"fa",
		"fa-AF",
		"ur",
		"ur-IN",
		"pa",
		"pa-Arab",
		"pa-PK",
		"uz",
		"uz-AF",
		"uz-Arab",
		"bn",
		"mr",
		"hi",
	],
	"requested digits": ["ar-u-nu-arab", "ar-EG-u-nu-latn", "fa-u-ca-gregory-nu-latn", "bn-u-nu-latn"],
};

for (const [name, tags] of Object.entries(languages)) {
	test(`steps are numbered in the digits of their language: ${name}`, async ({ colorScheme, page }) => {
		const steps = tags.map((lang) => h(Step, { key: lang, lang }, lang));
		await openUI(page, h(Stepper, { "aria-label": name, start: 40 }, steps), colorScheme);
		const numbers = tags.map((_, index) => 40 + index);
		expect(await wrongNumbers(page, name, numbers)).toBe(0);
	});
}

test("Arabic without a country keeps Western digits", async ({ colorScheme, page }) => {
	const steps = ["ar", "ar-001"].map((lang) => h(Step, { key: lang, lang }, lang));
	await openUI(page, h(Stepper, { "aria-label": "Arabic", start: 40 }, steps), colorScheme);
	// Current browsers write Western digits here. Older language data, such as Safari's on Ubuntu 24.04, does not.
	expect(await wrongNumbers(page, "Arabic", [40, 41], "en")).toBe(0);
});

const names = ["العنوان", "الدفع", "المراجعة"];
const steps = names.map((name) => h(Step, { key: name }, name));

test("steps take the digits of the page and still count from the list", async ({ colorScheme, page }) => {
	const lists = [
		h(Stepper, { "aria-label": "start", key: "start", start: 9 }, steps),
		h(Stepper, { "aria-label": "reversed", key: "reversed", reversed: true, start: 12 }, steps),
		h(Stepper, { "aria-label": "nested", key: "nested", lang: "fa", start: 4 }, steps),
	];
	await openUI(page, h("div", { dir: "rtl", lang: "ar-EG" }, lists), colorScheme);
	// The marks stay hidden, so a screen reader hears only the position it takes from the list.
	await expect(page.getByRole("list", { name: "start" })).toMatchAriaSnapshot(`
		- list "start":
		  - listitem: العنوان
		  - listitem: الدفع
		  - listitem: المراجعة
	`);
	expect(await wrongNumbers(page, "start", [9, 10, 11]), "start").toBe(0);
	expect(await wrongNumbers(page, "reversed", [12, 11, 10]), "reversed").toBe(0);
	expect(await wrongNumbers(page, "nested", [4, 5, 6]), "nested").toBe(0);
});

test("steps follow a reversed list without a start and an item with its own value", async ({ colorScheme, page }) => {
	const jump = h(Step, { key: "jump", value: 27 }, "Jump");
	const lists = [
		h(Stepper, { "aria-label": "reversed", key: "reversed", reversed: true }, steps),
		h(Stepper, { "aria-label": "longer", key: "longer", reversed: true }, steps, h(Step, null, "Next")),
		h(Stepper, { "aria-label": "value", key: "value" }, steps, jump, h(Step, null, "Next")),
		h(
			Stepper,
			{ "aria-label": "reversed value", key: "reversed value", reversed: true },
			h(Step, { value: 31 }, "Jump"),
			steps,
		),
	];
	await openUI(page, h("div", null, lists), colorScheme);
	expect(await wrongNumbers(page, "reversed", [3, 2, 1]), "reversed").toBe(0);
	expect(await wrongNumbers(page, "longer", [4, 3, 2, 1]), "longer").toBe(0);
	expect(await wrongNumbers(page, "value", [1, 2, 3, 27, 28]), "value").toBe(0);
	expect(await wrongNumbers(page, "reversed value", [31, 30, 29, 28]), "reversed value").toBe(0);
});

test("forced colors mark a failed step with dashes that show on a light and a dark canvas", async ({
	forcedColors,
	page,
}) => {
	const failing = [
		h(Step, { key: "cart" }, "Cart"),
		h(Step, { key: "address", status: "error" }, "Address"),
		h(Step, { active: true, key: "payment", status: "error" }, "Payment"),
	];
	for (const theme of ["dark", "light"] as const) {
		const [plain, ...failed] = await forcedEdges(
			page,
			h(Stepper, { "aria-label": "Checkout" }, failing),
			theme,
			".baui-step-mark",
		);
		expect(plain?.look[0], theme).toBe("solid");
		expect(failed, theme).toHaveLength(2);
		for (const { look, ratio } of failed) {
			// The fill of the current step ends inside the dashes, so they stay apart from it.
			expect(look, theme).toEqual(["dashed", "padding-box", "none"]);
			expect(ratio, theme).toBeGreaterThanOrEqual(3);
		}
	}
	await page.emulateMedia({ forcedColors });
});
