import { activate } from "@e2e/activateChoice";
import { bounds } from "@e2e/bounds";
import { lineCount } from "@e2e/brokenWords";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { checkFill, press, seekStart, serve } from "@e2e/setups/media";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import Audio from "@/components/media/Audio";

const labels = { play: "Play", pause: "Pause", seek: "Seek", mute: "Mute" };
const captions = { label: "English", srcLang: "en", src: "/chime.vtt" };

const open = async (page: Page, colorScheme: string | null | undefined) => {
	await serve(page);
	await mountUI(
		page,
		`import Audio from "./src/components/media/Audio";
		render(h(Audio, { "aria-label": "Voice note", src: "/chime.wav", preload: "auto",
			captions: ${JSON.stringify(captions)}, labels: ${JSON.stringify(labels)} }));`,
		colorScheme,
	);
	const group = page.getByRole("group", { name: "Voice note" });
	return {
		audio: group.locator("audio"),
		group,
		mute: group.getByRole("button", { name: "Mute" }),
		pause: group.getByRole("button", { name: "Pause" }),
		play: group.getByRole("button", { name: "Play" }),
		slider: group.getByRole("slider", { name: "Seek" }),
	};
};

test("Forma controls play, seek and mute the audio element by keyboard or touch", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	const { audio, mute, pause, play, slider } = await open(page, colorScheme);
	await expect(audio).toBeHidden();
	await expect(audio).not.toHaveAttribute("controls");
	await checkTarget(play, 44);
	await checkTarget(mute, 44);
	await expect(slider).toHaveAttribute("aria-valuetext", /^0:00 \/ 0:01$/u);

	// The recording is short. Repeating, it cannot end before the test sees it play.
	const repeat = async (on: boolean) =>
		audio.evaluate((element: HTMLAudioElement, value) => {
			element.loop = value;
		}, on);
	const time = async () => audio.evaluate((element: HTMLAudioElement) => element.currentTime);
	await repeat(true);
	await press(play, hasTouch, "Enter");
	await expect(pause).toBeVisible();
	await expect.poll(time).toBeGreaterThan(0);

	// For a jump from its end WebKit loads the recording again, and a slow machine can lose the jump. So it pauses first.
	await activate(pause, hasTouch);
	await expect(play).toBeVisible();
	await seekStart(slider, hasTouch);
	await expect.poll(time).toBe(0);
	await expect(slider).toHaveAttribute("aria-valuetext", "0:00 / 0:01");

	await press(mute, hasTouch, "Space");
	await expect(mute).toHaveAttribute("aria-pressed", "true");
	expect(await audio.evaluate((element: HTMLAudioElement) => element.muted)).toBe(true);

	// It ends by itself, and the button offers to play again.
	await repeat(false);
	await activate(play, hasTouch);
	await expect.poll(async () => audio.evaluate((element: HTMLAudioElement) => element.ended)).toBe(true);
	await expect(play).toBeVisible();
	await expect(slider).toHaveAttribute("aria-valuetext", "0:01 / 0:01");
});

test("the controls of a narrow player stand below each other in their order", async ({ colorScheme, page }) => {
	const { group, mute, play, slider } = await open(page, colorScheme);
	const rows = async (width: string) => {
		await group.evaluate((panel, value) => {
			panel.style.inlineSize = value;
		}, width);
		return Promise.all([bounds(play), bounds(slider), bounds(mute)]);
	};
	// Mute leaves the row first, then the timeline, so focus still moves along and down the panel.
	const [start, beside, below] = await rows("13rem");
	expect(beside.left).toBeGreaterThanOrEqual(start.right);
	expect(beside.top).toBeLessThan(start.bottom);
	expect(below.top).toBeGreaterThanOrEqual(start.bottom);
	const [first, second, third] = await rows("10rem");
	expect(second.top).toBeGreaterThanOrEqual(first.bottom);
	expect(third.top).toBeGreaterThanOrEqual(second.bottom);
	// Where the content sets the width, the timeline keeps room to seek.
	const [, fitted] = await rows("fit-content");
	expect(fitted.right - fitted.left).toBeGreaterThanOrEqual(112);
});

test("keeps the browser's controls until scripts run", async ({ colorScheme, noScripts, page }) => {
	const view = h(Audio, { "aria-label": "Voice note", captions, labels, preload: "none" });
	// Axe runs on the page with scripts, so both pages show the server markup.
	for (const browser of [noScripts, page]) {
		await openUI(browser, view, colorScheme);
		await expect(browser.getByLabel("Voice note")).toBeVisible();
		await expect(browser.getByLabel("Voice note")).toHaveAttribute("controls", "");
		await expect(browser.getByRole("button")).toHaveCount(0);
		await expect(browser.getByRole("group")).toHaveCount(0);
	}
});

test("in a right-to-left page, the video's toggles show captions and fill the screen with the player", async ({
	colorScheme,
	page,
}) => {
	const arabic = { play: "تشغيل", pause: "إيقاف مؤقت", seek: "موضع التشغيل", mute: "كتم الصوت" };
	const names = { ...arabic, captions: "الترجمة المكتوبة", fullscreen: "ملء الشاشة" };
	await serve(page);
	await mountUI(
		page,
		`import Video from "./src/components/media/Video";
		render(h("div", { dir: "rtl", lang: "ar" }, h(Video, { "aria-label": "إيرادات الأسبوع", src: "/chart.webm",
			captions: { label: "العربية", srcLang: "ar", src: "/chart.vtt" }, labels: ${JSON.stringify(names)} })));`,
		colorScheme,
	);
	const group = page.getByRole("group", { name: "إيرادات الأسبوع" });
	const video = group.locator("video");
	const toggle = group.getByRole("button", { name: "الترجمة المكتوبة" });
	const mode = async () => video.evaluate((element: HTMLVideoElement) => element.textTracks[0]?.mode);
	// The play button leads the row from the right.
	const [play, mute] = await Promise.all([
		bounds(group.getByRole("button", { name: "تشغيل" })),
		bounds(group.getByRole("button", { name: "كتم الصوت" })),
	]);
	expect(play.right).toBeGreaterThan(mute.right);

	await expect(toggle).toHaveAttribute("aria-pressed", "false");
	await toggle.click();
	await expect.poll(mode).toBe("showing");
	await expect(toggle).toHaveAttribute("aria-pressed", "true");
	await toggle.click();
	await expect.poll(mode).toBe("hidden");
	await expect(toggle).toHaveAttribute("aria-pressed", "false");

	await checkFill(page, group.getByRole("button", { name: "ملء الشاشة" }), "إيرادات الأسبوع");
});

test("the times follow the language of the page and keep their reading order", async ({ colorScheme, page }) => {
	await serve(page);
	await mountUI(
		page,
		`import Audio from "./src/components/media/Audio";
		render(h(Audio, { "aria-label": "Voice note", src: "/chime.wav", preload: "auto",
			captions: ${JSON.stringify(captions)}, labels: ${JSON.stringify(labels)} }));`,
		colorScheme,
	);
	const slider = page.getByRole("slider", { name: "Seek" });
	await expect(slider).toHaveAttribute("aria-valuetext", "0:00 / 0:01");
	// The page changes its language while the player is paused, so no media event reports it.
	await page.evaluate(() => {
		Object.assign(document.documentElement, { dir: "rtl", lang: "ar-EG" });
	});
	await expect(slider).toHaveAttribute("aria-valuetext", "٠:٠٠ / ٠:٠١");
	const [elapsed, total] = [page.getByText("٠:٠٠", { exact: true }), page.getByText("٠:٠١", { exact: true })];
	expect((await bounds(elapsed)).left).toBeGreaterThan((await bounds(total)).right);
	// The hour or minute stays left of the seconds, as every clock with these digits reads.
	const order = await total.evaluate((element) =>
		[0, 1, 2, 3].map((index) => {
			const digit = document.createRange();
			digit.setStart(element.firstChild ?? element, index);
			digit.setEnd(element.firstChild ?? element, index + 1);
			return digit.getBoundingClientRect().left;
		}),
	);
	expect(order).toEqual([...order].sort((a, b) => a - b));
});

// A pressed toggle has a quiet fill and no ring. Forced colors drop the fill, so they keep the double edge.
const checkPressed = async (toggle: Locator) => {
	const forced = await toggle.page().evaluate(() => matchMedia("(forced-colors: active)").matches);
	const fill = () => toggle.evaluate((element) => getComputedStyle(element).backgroundColor);
	const off = await fill();
	await toggle.click();
	await expect(toggle).toHaveAttribute("aria-pressed", "true");
	await toggle.page().mouse.move(0, 0);
	await expect(toggle).toHaveCSS("box-shadow", "none");
	await expect(toggle).toHaveCSS("border-top-style", forced ? "double" : "none");
	await expect.poll(async () => forced || (await fill()) !== off).toBe(true);
};

test("a video's controls take two rows on a phone, and a toggle that is on has a fill", async ({
	colorScheme,
	page,
}) => {
	const names = { ...labels, captions: "Captions", fullscreen: "Full screen" };
	await serve(page);
	await mountUI(
		page,
		`import Video from "./src/components/media/Video";
		render(h("div", { style: { inlineSize: "16rem" } }, h(Video, { "aria-label": "Chart", src: "/chart.webm",
			captions: { label: "English", srcLang: "en", src: "/chart.vtt" }, labels: ${JSON.stringify(names)} })));`,
		colorScheme,
	);
	const group = page.getByRole("group", { name: "Chart" });
	const toggle = group.getByRole("button", { name: "Captions" });
	const place = async () =>
		Promise.all([
			bounds(group.getByRole("slider", { name: "Seek" })),
			bounds(group.getByRole("button", { name: "Play" })),
			bounds(toggle),
			bounds(group),
		]);
	const [slider, play, captionsToggle, panel] = await place();
	expect(slider.bottom).toBeLessThanOrEqual(play.top);
	expect(slider.width).toBeGreaterThan(panel.width / 2);
	expect(captionsToggle.top).toBeCloseTo(play.top, 0);
	const times = group.locator(".baui-player-timeline > span");
	const [elapsed, total] = await Promise.all([bounds(times.first()), bounds(times.last())]);
	expect(elapsed.right).toBeLessThanOrEqual(slider.left);
	expect(await lineCount(times.first())).toBe(1);
	expect(total.left).toBeGreaterThanOrEqual(slider.right);
	await checkPressed(toggle);
	// With more room everything shares one row again.
	await page.setViewportSize({ width: 900, height: 800 });
	await group.evaluate((element) => {
		(element.parentElement ?? element).style.inlineSize = "36rem";
	});
	const [wide, start] = await place();
	expect(wide.top).toBeLessThan(start.bottom);
	expect(wide.left).toBeGreaterThanOrEqual(start.right);
});
