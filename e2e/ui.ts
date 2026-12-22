import { fileURLToPath } from "node:url";

import type { Page } from "@playwright/test";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { libraryCSS } from "../tools/styles.ts";

const styles = libraryCSS();

// Pages opened with scripts off. Firefox never returns from page.evaluate there, so these pages
// keep system fonts. Text size checks on them must not depend on the font.
export const scriptless = new WeakSet<Page>();

// Text is measured in bundled fonts only. System fonts differ between machines and CI runners.
// The theme font has no Arabic letters, so a second face of the same family supplies them.
// Faces combine by character range only when their other descriptors match, so both
// claim the same weights. Each lists only the characters its file contains.
const fonts = [
	{
		descriptors: {
			unicodeRange:
				"U+20-7E,U+A0-AC,U+AE-FF,U+102,U+131,U+152-153,U+2C6,U+2DA,U+2DC,U+300-301,U+303-304,U+308,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2039-203A,U+2044,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215",
			weight: "100 1000",
		},
		file: new URL("../stories/assets/forma/dm-sans.woff2", import.meta.url),
		path: "/fonts/dm-sans.woff2",
	},
	{
		descriptors: {
			unicodeRange: "U+0600-06FF,U+0750-077F,U+0870-08FF,U+FB50-FDFF,U+FE70-FEFF",
			weight: "100 1000",
		},
		file: new URL(
			import.meta
				.resolve("@fontsource-variable/noto-sans-arabic/files/noto-sans-arabic-arabic-wght-normal.woff2"),
		),
		path: "/fonts/noto-sans-arabic.woff2",
	},
];

const loadFonts = (page: Page) =>
	page.evaluate(
		async (faces) => {
			for (const { descriptors, path } of faces) {
				document.fonts.add(await new FontFace("DM Sans", `url("${path}")`, descriptors).load());
			}
		},
		fonts.map(({ descriptors, path }) => ({ descriptors, path })),
	);

export const openUI = async (page: Page, node: ReactNode, colorScheme?: string | null, dir?: string) => {
	const theme = colorScheme === "dark" ? "dark" : "light";
	const direction = dir === undefined ? "" : ` dir="${dir}"`;
	const body = `<!doctype html><html lang="en"${direction}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Workspace</title><style>${styles} body{margin:0} main.baui{padding:var(--baui-space-16);background:var(--baui-panel);min-height:100dvh}</style></head><body><main class="baui" data-theme="${theme}"><h1>Workspace</h1>${renderToStaticMarkup(node)}</main></body></html>`;
	for (const { file, path } of fonts) {
		await page.route(`https://fixture.test${path}`, (route) => route.fulfill({ path: fileURLToPath(file) }));
	}
	await page.route("https://fixture.test/", (route) => route.fulfill({ body, contentType: "text/html" }));
	await page.goto("https://fixture.test/");
	// Fonts added by script stay loaded when a test resizes the viewport. Chromium recreates
	// stylesheet font faces unloaded then, and the next measurement would use system fonts.
	// Pages without scripts keep system fonts, so tests measure text only on pages with scripts.
	if (!scriptless.has(page)) {
		await loadFonts(page);
	}
};
