import { mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { type Browser, chromium, type Page } from "@playwright/test";
import { preview } from "vite";

import { showcase } from "../visual/pages/showcase.ts";

// README images. Each shot is captured in light and dark from the built Storybook.
// Edit this list to change what the README shows, then run `pnpm run docs:screenshots`.
interface Shot {
	name: string;
	story: string;
	width: number;
	height: number;
	/** Address of a page inside the story, as it stands after the # in the browser. */
	address?: string;
	/** Crop to this element plus a margin instead of capturing the viewport. */
	crop?: string;
	/** Device pixel ratio. Large shots use less to stay small. */
	scale?: number;
}

// Close-ups share one viewport width, so they appear at the same scale side by side.
const detail = { story: showcase, width: 1100, height: 900 };
const shots: Shot[] = [
	{ name: "dashboard", story: showcase, width: 1440, height: 900, scale: 1.5 },
	{ name: "phone", story: showcase, width: 390, height: 844 },
	{ name: "inbox", ...detail, address: "inbox/maya", crop: "main", scale: 1.5 },
	{ name: "calendar", ...detail, address: "calendar", crop: "main", scale: 1.5 },
	{ name: "table", ...detail, crop: ".baui-panel:has(#latest-title)" },
	{ name: "chart", ...detail, address: "analytics", crop: ".baui-panel:has(#sales-title)" },
];
const modes = ["light", "dark"] as const;
const output = "docs/images";
// Shots land here first, so a failed run leaves the committed images untouched.
const staging = "reports/docs-images";
// Lossy WebP keeps text sharp at a fraction of the PNG size.
const quality = 0.86;
const margin = 12;

const load = async (page: Page, url: string, mode: (typeof modes)[number], address = "") => {
	await page.goto(`${url}&globals=mode:${mode};direction:ltr#${address}`);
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
const region = async (page: Page, selector: string) => {
	const box = await page.locator(selector).evaluate((element) => {
		const { height, left, top, width } = element.getBoundingClientRect();
		return { height, left: left + scrollX, top: top + scrollY, width };
	});
	return {
		x: box.left - margin,
		y: box.top - margin,
		width: box.width + 2 * margin,
		height: box.height + 2 * margin,
	};
};

const capture = async (page: Page, shot: Shot) => {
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
				await load(page, `${base}iframe.html?viewMode=story&id=${shot.story}`, mode, shot.address);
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
