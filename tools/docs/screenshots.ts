import { mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { type Browser, chromium, type Page } from "@playwright/test";
import { preview } from "vite";

// README images. Each shot is captured in light and dark from the built Storybook.
// Edit this list to change what the README shows, then run `pnpm run docs:screenshots`.
interface Shot {
	name: string;
	story: string;
	width: number;
	height: number;
	/** Click this element first, e.g. to open an overlay. */
	click?: string;
	/** Crop to these elements plus a margin instead of capturing the viewport. */
	crop?: string[];
	/** Device pixel ratio. Large shots use less to stay small. */
	scale?: number;
}

const forma = "layout-shell--forma";
// Close-ups share one viewport width, so they appear at the same scale side by side.
// Below about 1100px the orders beside the sidebar turn from a table into a list.
const detail = { width: 1100, height: 900 };
const shots: Shot[] = [
	{ name: "dashboard", story: forma, width: 1440, height: 900, scale: 1.5 },
	{ name: "phone", story: forma, width: 390, height: 844 },
	{ name: "forms", story: forma, ...detail, crop: ["#builder"] },
	{ name: "table", story: forma, ...detail, crop: ["#recent"] },
	{ name: "chart", story: "charts-chart--playground", ...detail, crop: ["#storybook-root .baui-panel"] },
	{
		name: "overlay",
		story: forma,
		...detail,
		click: "[popovertarget='updates']",
		crop: [".store-bar", "#updates", ".baui-metrics"],
	},
];
const modes = ["light", "dark"] as const;
const output = "docs/images";
// Shots land here first, so a failed run leaves the committed images untouched.
const staging = "reports/docs-images";
// Lossy WebP keeps text sharp at a fraction of the PNG size.
const quality = 0.86;
const margin = 12;

const load = async (page: Page, url: string, mode: (typeof modes)[number]) => {
	await page.goto(`${url}&globals=mode:${mode};direction:ltr`);
	await page.locator(`#storybook-root > .baui[data-theme="${mode}"]`).waitFor();
	await page.evaluate(async () => {
		// Only the Forma story loads its font, so add it for every example.
		const font = new FontFace("DM Sans", 'url("/forma/dm-sans.woff2")', { weight: "100 1000" });
		document.fonts.add(await font.load());
		await document.fonts.ready;
		await Promise.all(Array.from(document.images, (image) => image.decode()));
	});
};

// Document coordinates, so a crop below the fold works without scrolling.
const region = async (page: Page, selectors: string[]) => {
	const boxes = await Promise.all(
		selectors.map((selector) =>
			page
				.locator(selector)
				.first()
				.evaluate((element) => {
					const { bottom, left, right, top } = element.getBoundingClientRect();
					return {
						bottom: bottom + scrollY,
						left: left + scrollX,
						right: right + scrollX,
						top: top + scrollY,
					};
				}),
		),
	);
	const left = Math.max(0, Math.min(...boxes.map((box) => box.left)) - margin);
	const top = Math.max(0, Math.min(...boxes.map((box) => box.top)) - margin);
	const right = Math.max(...boxes.map((box) => box.right)) + margin;
	const bottom = Math.max(...boxes.map((box) => box.bottom)) + margin;
	return { x: left, y: top, width: right - left, height: bottom - top };
};

const capture = async (page: Page, shot: Shot) => {
	if (shot.click !== undefined) {
		await page.locator(shot.click).first().click();
		await page.mouse.move(0, 0);
	}
	if (shot.crop === undefined) {
		return page.screenshot({ animations: "disabled" });
	}
	return page.screenshot({ animations: "disabled", fullPage: true, clip: await region(page, shot.crop) });
};

// Chromium encodes WebP natively, so the script needs no image dependency.
const encode = async (page: Page, png: Buffer) => {
	const data = await page.evaluate(
		async ({ base64, level }) => {
			const source = await (await fetch(`data:image/png;base64,${base64}`)).blob();
			const bitmap = await createImageBitmap(source);
			const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
			canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
			const image = await canvas.convertToBlob({ type: "image/webp", quality: level });
			return { type: image.type, bytes: [...new Uint8Array(await image.arrayBuffer())] };
		},
		{ base64: png.toString("base64"), level: quality },
	);
	if (data.type !== "image/webp") {
		throw new Error(`Expected WebP output, got ${data.type}`);
	}
	return Buffer.from(data.bytes);
};

const run = async (browser: Browser, base: string) => {
	const encoder = await browser.newPage();
	for (const shot of shots) {
		for (const mode of modes) {
			const context = await browser.newContext({
				viewport: { width: shot.width, height: shot.height },
				deviceScaleFactor: shot.scale ?? 2,
				colorScheme: mode,
				reducedMotion: "reduce",
			});
			const page = await context.newPage();
			page.setDefaultTimeout(15000);
			try {
				await load(page, `${base}iframe.html?viewMode=story&id=${shot.story}`, mode);
				const file = join(staging, `${shot.name}-${mode}.webp`);
				writeFileSync(file, await encode(encoder, await capture(page, shot)));
			} catch (error) {
				throw new Error(`Could not capture ${shot.name} in ${mode} from ${shot.story}`, { cause: error });
			} finally {
				await context.close();
			}
		}
	}
	rmSync(output, { recursive: true, force: true });
	renameSync(staging, output);
	const files = readdirSync(output).map((file) => ({ file, size: statSync(join(output, file)).size }));
	const total = files.reduce((sum, { size }) => sum + size, 0);
	for (const { file, size } of files) {
		process.stdout.write(`${join(output, file)}  ${String(Math.round(size / 1024))} KB\n`);
	}
	process.stdout.write(`Captured ${String(files.length)} images, ${String(Math.round(total / 1024))} KB in all.\n`);
};

rmSync(staging, { recursive: true, force: true });
mkdirSync(staging, { recursive: true });
const server = await preview({
	configFile: false,
	build: { outDir: "reports/storybook" },
	preview: { host: "127.0.0.1", port: 0 },
});
const browser = await chromium.launch();
try {
	const url = server.resolvedUrls?.local[0];
	if (url === undefined) {
		throw new Error("Storybook preview did not start. Run pnpm run storybook:build first.");
	}
	await run(browser, url);
} finally {
	await browser.close();
	await server.close();
}
