import { activate } from "@e2e/activateChoice";
import { bounds, inline } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { arrows, checkTarget } from "@e2e/checks";
import { distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";

import Carousel from "./Carousel";

const names = Array.from({ length: 6 }, (_, index) => `Slide ${String(index + 1)}`);
const labels = { "aria-label": "Needs your attention", nextLabel: "Next", previousLabel: "Previous" };

const mount = (page: Page, colorScheme: string | null | undefined, dir = "ltr") =>
	mountUI(
		page,
		`import Carousel from "./src/components/layout/Carousel";
		import Panel from "./src/components/layout/Panel";
		const slides = ${JSON.stringify(names)}.map((name) => h("li", { key: name }, h(Panel, null, name)));
		const position = (first, last, count) => first + "-" + last + " / " + count;
		render(h("div", { dir: ${JSON.stringify(dir)} }, h(Carousel, { ...${JSON.stringify(labels)}, position }, slides)));`,
		colorScheme,
	);

// How far a slide's leading edge sits from the row's, in the row's writing direction.
const lead = async (track: Locator, slide: Locator, dir: string) => {
	const [row, box] = await Promise.all([bounds(track), bounds(slide)]);
	return dir === "rtl" ? row.right - box.right : box.left - row.left;
};

// Whether the row has stopped scrolling. A key pressed while a button's smooth scroll still runs is
// lost when that scroll ends at its own target.
const still = async (track: Locator) =>
	track.evaluate(async (element) => {
		const before = element.scrollLeft;
		for (const frame of [1, 2]) {
			await new Promise((resolve) => {
				requestAnimationFrame(() => {
					resolve(frame);
				});
			});
		}
		return element.scrollLeft === before;
	});

test("the next slide peeks in and the buttons and arrow keys move one slide at a time", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	await mount(page, colorScheme);
	const track = page.getByRole("list", { name: "Needs your attention" });
	const slides = page.getByRole("listitem");
	const previous = page.getByRole("button", { name: "Previous" });
	const next = page.getByRole("button", { name: "Next" });
	const position = page.getByText(/^\d-\d \/ 6$/u);
	await expect(position).toHaveText(/^1-[123] \/ 6$/u);
	await expect(previous).toHaveAttribute("aria-disabled", "true");
	await checkTarget(next, 44);
	expect(await arrows(page.locator("body"))).toEqual(["90deg", "-90deg"]);
	// The position counts the whole slides that fill the row, then the next one shows a strip of itself.
	const shown = Number((await position.textContent())?.at(2));
	const row = await bounds(track);
	const edges = await Promise.all(names.map(async (_, index) => bounds(slides.nth(index))));
	expect(edges.filter((box) => box.right <= row.right + 1)).toHaveLength(shown);
	expect(row.right - (await bounds(slides.nth(shown))).left).toBeGreaterThanOrEqual(24);
	const range = (first: number) => `${String(first)}-${String(first + shown - 1)} / 6`;
	await activate(next, hasTouch);
	await expect(position).toHaveText(range(2));
	await expect.poll(async () => lead(track, slides.nth(1), "ltr")).toBeCloseTo(0, 0);
	await expect(previous).toHaveAttribute("aria-disabled", "false");
	await expect.poll(async () => still(track)).toBe(true);
	await track.focus();
	await page.keyboard.press("ArrowRight");
	await expect(position).toHaveText(range(3));
	await track.evaluate((element) => {
		element.scrollTo({ left: element.scrollWidth });
	});
	await expect(position).toHaveText(range(7 - shown));
	await expect(next).toHaveAttribute("aria-disabled", "true");
	await activate(previous, hasTouch);
	await expect(position).toHaveText(range(6 - shown));
	await expect(next).toHaveAttribute("aria-disabled", "false");
});

test("slides start at the right in RTL, where the arrows point the other way", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	await mount(page, colorScheme, "rtl");
	const track = page.getByRole("list");
	const slides = page.getByRole("listitem");
	const next = page.getByRole("button", { name: "Next" });
	expect(await lead(track, slides.first(), "rtl")).toBeCloseTo(0, 0);
	expect(await arrows(page.locator("body"))).toEqual(["-90deg", "90deg"]);
	await activate(next, hasTouch);
	await expect(page.getByText(/^2-\d \/ 6$/u)).toBeVisible();
	await expect.poll(async () => lead(track, slides.nth(1), "rtl")).toBeCloseTo(0, 0);
	await activate(page.getByRole("button", { name: "Previous" }), hasTouch);
	await expect(page.getByText(/^1-\d \/ 6$/u)).toBeVisible();
	await expect.poll(async () => lead(track, slides.first(), "rtl")).toBeCloseTo(0, 0);
});

// Opens the hidden page and returns where the text below the row sits in each of the next frames.
const open = (page: Page) =>
	page.evaluate(async () => {
		const [view, below] = [document.querySelector("#view"), document.querySelector("#below")];
		view?.removeAttribute("hidden");
		const tops = [];
		for (let frame = 0; frame < 12; frame += 1) {
			await new Promise((resolve) => {
				requestAnimationFrame(resolve);
			});
			tops.push(Math.round(below?.getBoundingClientRect().top ?? Number.NaN));
		}
		return tops;
	});

for (const { buttons, count, outcome } of [
	{ buttons: 2, count: 6, outcome: "with its buttons and position" },
	{ buttons: 0, count: 1, outcome: "without buttons, as its only slide fits" },
]) {
	test(`a row in a page that starts hidden opens ${outcome} and does not shift the page`, async ({
		colorScheme,
		page,
	}) => {
		await mountUI(
			page,
			`import Carousel from "./src/components/layout/Carousel";
			import Panel from "./src/components/layout/Panel";
			const slides = ${JSON.stringify(names.slice(0, count))}.map((name) => h("li", { key: name }, h(Panel, null, name)));
			const position = (first, last, count) => first + "-" + last + " / " + count;
			render(h("div", { id: "view", hidden: true },
				h(Carousel, { ...${JSON.stringify(labels)}, position }, slides),
				h("p", { id: "below" }, "Orders")));`,
			colorScheme,
		);
		const tops = await open(page);
		await expect(page.getByRole("button")).toHaveCount(buttons);
		await expect(page.getByText(/^1-[123] \/ 6$/u).filter({ visible: true })).toHaveCount(buttons / 2);
		const settled = Math.round((await bounds(page.locator("#below"))).top);
		expect(new Set(tops), "The text below the row stays in place").toEqual(new Set([settled]));
	});
}

test("without scripts the row still scrolls, with no buttons", async ({ colorScheme, noScripts, page }) => {
	const view = h(
		Carousel,
		labels,
		names.map((name) => h("li", { key: name }, h(Panel, null, name))),
	);
	// Axe runs on the page with scripts, so both pages show the server markup.
	for (const browser of [noScripts, page]) {
		await openUI(browser, view, colorScheme);
		const slides = browser.getByRole("listitem");
		await expect(browser.getByRole("button")).toHaveCount(0);
		await expect(slides.first()).toBeInViewport();
		await expect(slides.last()).not.toBeInViewport();
		await slides.last().scrollIntoViewIfNeeded();
		await expect(slides.last()).toBeInViewport();
		await expect(slides.first()).not.toBeInViewport();
	}
});

for (const [length, position] of [
	["long", '"Slides " + first + " to " + last + " of " + count * 10'],
	["short", 'first + " of " + count'],
] as const) {
	test(`a ${length} position keeps its numbers whole and the buttons together at 200% text`, async ({
		colorScheme,
		page,
	}) => {
		const code = `import Carousel from "./src/components/layout/Carousel";
			const slides = Array.from({ length: 120 }, (_, index) => h("li", { key: index }, "Slide " + (index + 1)));
			const position = (first, last, count) => ${position};
			render(h(Carousel, { ...${JSON.stringify(labels)}, position }, slides));`;
		await mountUI(page, code, colorScheme);
		await enlarge(page, 320);
		await expect(page.getByText(/of 120/u)).toBeVisible();
		expect(await brokenWords(page.locator(".baui-carousel-controls"))).toEqual([]);
		const buttons = ["Previous", "Next"].map(async (name) => bounds(page.getByRole("button", { name })));
		const [previous, next] = await Promise.all(buttons);
		expect(next?.top).toBe(previous?.top);
	});
}

test("in a narrow card the controls and slides stay inside at 200% text", async ({ colorScheme, page }) => {
	await mount(page, colorScheme);
	await enlarge(page, 320);
	const carousel = page.locator(".baui-carousel");
	await carousel.evaluate((element) => {
		element.style.width = "110px";
	});
	const next = page.getByRole("button", { name: "Next" });
	await expect(next).toBeVisible();
	const card = await bounds(carousel);
	const parts = [page.getByRole("button", { name: "Previous" }), next, page.getByRole("listitem").first()];
	for (const { left, right } of await Promise.all(parts.map(bounds))) {
		expect(left).toBeGreaterThanOrEqual(card.left - 1);
		expect(right).toBeLessThanOrEqual(card.right + 1);
	}
});

test("on a phone the row runs to the panel's edges while its slides line up with the content", async ({
	colorScheme,
	page,
}) => {
	const slides = names.map((name) => h("li", { key: name }, name));
	const view = h(Panel, null, h("p", null, "Photos"), h(Carousel, { "aria-label": "Photos" }, slides));
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, view, colorScheme, dir);
		await page.setViewportSize({ width: 390, height: 640 });
		const panel = await bounds(page.locator(".baui-panel"));
		const title = await bounds(page.locator("p"));
		const row = await bounds(page.getByRole("list"));
		const slide = await bounds(page.getByRole("listitem").first());
		// Forced colors add a border of 1px.
		expect(Math.abs(row.left - panel.left)).toBeLessThanOrEqual(1);
		expect(Math.abs(row.right - panel.right)).toBeLessThanOrEqual(1);
		expect(inline(slide, dir).start).toBeCloseTo(inline(title, dir).start, 0);
	}
});

// Browsers without scroll-driven animations cut the row off instead.
test("from tablets up the row fades where more slides follow, and its last slide ends sharp", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none", reducedMotion: "reduce" });
	const style = { background: "#000", blockSize: "6rem" };
	const slides = names.map((name) => h("li", { key: name }, h("div", { "aria-hidden": true, style })));
	const fades = await page.evaluate(() => CSS.supports("animation-timeline: scroll(self inline)"));
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, h(Carousel, { "aria-label": "Photos" }, slides), "light", dir);
		await page.setViewportSize({ width: 800, height: 640 });
		const { bottom, left, right, top } = await bounds(page.getByRole("list"));
		const ends = { ltr: [left + 3, right - 3], rtl: [right - 3, left + 3] }[dir] ?? [];
		const fill = async (x = 0) => distance(await painted(page, x, (top + bottom) / 2), "rgb(0 0 0)");
		expect(await fill(ends[0]), `${dir}: the first slide starts sharp`).toBe(0);
		expect((await fill(ends[1])) > 100, `${dir}: the row fades`).toBe(fades);
		await page.getByRole("list").evaluate((row) => {
			row.scrollTo({ behavior: "instant", left: row.scrollWidth * (row.matches(":dir(rtl)") ? -1 : 1) });
		});
		await expect.poll(async () => fill(ends[1]), `${dir}: the last slide ends sharp`).toBe(0);
	}
});
