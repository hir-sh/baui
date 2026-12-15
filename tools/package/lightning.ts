import { deepStrictEqual, notDeepStrictEqual, notStrictEqual, ok } from "node:assert";

import { chromium } from "@playwright/test";
import { transform } from "lightningcss";

import { tokenNames } from "../styles.ts";

// Vite minifies CSS with Lightning CSS and by default targets Chrome 111, which lacks light-dark().
// Lightning CSS then rewrites each call into variables that only resolve where color-scheme is set.
const targets = { chrome: 111 << 16 };

// The narrow and wide canvas, each with every way to switch the scheme inside another.
const widths = [375, 1280];
const ids = ["dark", "dock", "inner", "light", "nested", "strip"] as const;
const markup = `
	<div class="baui" id="light"><nav class="baui-navbar" data-theme="dark" id="dock"></nav></div>
	<div class="baui" data-theme="dark" id="dark">
		<div class="baui" data-theme="light" id="nested"></div>
		<div class="baui" id="inner"></div>
		<nav class="baui-navbar" data-theme="light" id="strip"></nav>
	</div>`;

// The README asks apps to restyle the theme from their own unlayered stylesheet.
const overridden = "--baui-primary";
const override = `.baui { ${overridden}: #010203; }`;
const unresolved = "rgba(0, 0, 0, 0) | none | none";

// Tone roles are declared on elements with data-tone, so each tone that declares them gets its own
// probe. Minified selectors drop the quotes.
const toneNames = (css: string) => [
	...new Set(
		Array.from(
			css.matchAll(/data-tone=["']?([a-z]+)(?=[^{}]*\{\s*(?:[^{}]*;\s*)?--baui-tone-[\w-]+:)/gu),
			([, tone = ""]) => tone,
		),
	),
];

// Runs in the page. An unresolved token leaves every probe property at its initial value.
const resolve = ({ names, scopes, tones }: { names: readonly string[]; scopes: typeof ids; tones: string[] }) => {
	const read = (id: string, name: string, tone?: string) => {
		const probe = document.getElementById(id)?.appendChild(document.createElement("i"));
		if (!probe) {
			throw new Error(`Missing scope ${id}`);
		}
		if (tone !== undefined) {
			probe.setAttribute("data-tone", tone);
		}
		probe.style.background = `var(${name})`;
		probe.style.boxShadow = `var(${name})`;
		const { backgroundColor, backgroundImage, boxShadow } = getComputedStyle(probe);
		probe.remove();
		return [backgroundColor, backgroundImage, boxShadow].join(" | ");
	};
	const value = (id: string, name: string) =>
		name.startsWith("--baui-tone-") ? tones.map((tone) => read(id, name, tone)).join(" / ") : read(id, name);
	return Object.fromEntries(
		names.map((name) => [name, Object.fromEntries(scopes.map((id) => [id, value(id, name)]))] as const),
	);
};

const launch = () =>
	chromium.launch().catch((error: unknown) => {
		throw new Error("The theme check needs Playwright Chromium: pnpm run browsers:install", {
			cause: error,
		});
	});

// One report per stylesheet and width.
const render = async (sheets: readonly string[]) => {
	const browser = await launch();
	try {
		const page = await browser.newPage();
		const reports = [];
		for (const css of sheets) {
			for (const width of widths) {
				await page.setViewportSize({ width, height: 800 });
				await page.setContent(`<!doctype html><style>${css}</style><style>${override}</style>${markup}`);
				reports.push(await page.evaluate(resolve, { names: tokenNames(), scopes: ids, tones: toneNames(css) }));
			}
		}
		return reports;
	} finally {
		await browser.close();
	}
};

type Report = Awaited<ReturnType<typeof render>>[number];

// Reads one token across the scopes. A missing value counts as unresolved.
const scopesOf = (report: Report, name: string) => {
	const scopes = report[name];
	if (!scopes) {
		throw new Error(`Missing token ${name}`);
	}
	return (...wanted: (typeof ids)[number][]) => wanted.map((id) => scopes[id] ?? unresolved);
};

// Each light-dark() token resolves in every scope and differs between the modes.
const checkThemed = (css: string, report: Report) => {
	for (const [, name = ""] of css.matchAll(/(--baui-[\w-]+):[^;}]*light-dark\(/gu)) {
		const read = scopesOf(report, name);
		for (const value of read(...ids)) {
			ok(!value.includes(unresolved), `${name} does not resolve`);
		}
		if (name !== overridden) {
			notDeepStrictEqual(read("light"), read("dark"), `${name} looks the same in light and dark themes`);
		}
	}
};

// Every scope follows its own scheme, and the app's theme override reaches each Theme.
const checkScopes = (report: Report) => {
	const ink = scopesOf(report, "--baui-ink");
	const [dark, light] = ink("dark", "light");
	notStrictEqual(dark, light, "Light and dark themes share an ink color");
	deepStrictEqual(
		ink("dock", "nested", "inner", "strip"),
		[dark, light, light, light],
		"A scope keeps its parent's colors",
	);
	const primary = scopesOf(report, overridden)("dark", "inner", "light", "nested");
	deepStrictEqual(primary, Array(4).fill("rgb(1, 2, 3) | none | none"), "A theme override is lost");
};

/** Prove every token resolves in both modes after a default Vite build, as with native light-dark(). */
export const checkThemes = async (css: string) => {
	const lowered = transform({ filename: "styles.css", code: Buffer.from(css), minify: true, targets }).code;
	const reports = await render([css, new TextDecoder().decode(lowered)]);
	const native = reports.slice(0, widths.length);
	deepStrictEqual(
		reports.slice(widths.length),
		native,
		"Tokens resolve differently after Lightning CSS lowers light-dark()",
	);
	for (const report of native) {
		checkThemed(css, report);
		checkScopes(report);
	}
};
