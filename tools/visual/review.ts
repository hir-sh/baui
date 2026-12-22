import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";

import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { inLanes, workers } from "../parallel.ts";
import { checkConsumer } from "./consumer.ts";
import { compare, gallery } from "./gallery.ts";
import { inspectSpacing } from "./gaps.ts";
import { checkIcons } from "./icons.ts";
import { inspectBehavior, reveal } from "./interact.ts";
import { inspectFamilies, inspectQuiet, measureReferences } from "./members.ts";
import { inspectTints } from "./paint.ts";
import { checkWidths } from "./references.ts";
import { dropCornerShape, inspectCorners } from "./shapes.ts";
import { captureStates } from "./states.ts";

interface Story {
	name: string;
	id: string;
	translated: string;
}

const standard = [
	{ width: 390, height: 844, mode: "light" },
	{ width: 1440, height: 900, mode: "dark" },
	{ width: 320, height: 640, mode: "dark", rtl: true },
	{ width: 375, height: 667, mode: "light", large: true },
] as const;
const samples = [
	...standard,
	{ width: 390, height: 844, mode: "dark" },
	{ width: 768, height: 1024, mode: "light" },
	{ width: 1024, height: 768, mode: "dark" },
	{ width: 1440, height: 900, mode: "light" },
] as const satisfies readonly Profile[];

interface Profile {
	width: number;
	height: number;
	mode: "light" | "dark";
	rtl?: boolean;
	large?: boolean;
}

const open = async (page: Page, url: string, name: string, profile: Profile) => {
	const { height, large, mode, rtl, width } = profile;
	await page.setViewportSize({ width, height });
	await page.mouse.move(0, 0);
	const direction = rtl === true ? "rtl" : "ltr";
	const args = name === "Theme" ? `;mode:${mode}` : "";
	await page.goto(`${url}&globals=mode:${mode};direction:${direction}&args=className:story-probe${args}`);
	await page.locator(`#storybook-root > .baui[data-theme="${mode}"][dir="${direction}"]`).waitFor();
	await page.evaluate(async (zoom) => {
		const font = new FontFace("DM Sans", 'url("/forma/dm-sans.woff2")', { weight: "100 1000" });
		document.fonts.add(await font.load());
		if (zoom === true) {
			document.documentElement.style.fontSize = "200%";
		}
	}, large);
	// Before reveal opens anything on purpose.
	const quiet = await inspectQuiet(page.locator("#storybook-root"));
	await reveal(page, name);
	if (name !== "Tooltip") {
		await page.mouse.move(0, 0);
	}
	await page.evaluate(async () => {
		await document.fonts.ready;
		await Promise.all(Array.from(document.images, (image) => image.decode()));
	});
	return quiet;
};

const inspect = async (page: Page, mode: Profile["mode"]) => {
	// A CSS transform can break light-dark() even with the right theme attribute.
	const palette = await page.locator("#storybook-root > .baui").evaluate((root) => {
		const { backgroundColor, color, colorScheme } = getComputedStyle(root);
		return { backgroundColor, color, colorScheme };
	});
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	);
	const { incomplete, violations } = await new AxeBuilder({ page })
		.include("#storybook-root")
		.withRules(["color-contrast", "target-size"])
		.analyze();
	const issues = violations.flatMap((rule) =>
		rule.nodes.map((node) => `${rule.id}: ${node.target.join(" ")} ${node.failureSummary ?? ""}`),
	);
	const ink = mode === "dark" ? "rgb(246, 246, 250)" : "rgb(25, 25, 31)";
	if (palette.colorScheme !== mode || palette.color !== ink || palette.backgroundColor === "rgba(0, 0, 0, 0)") {
		issues.push(`Broken ${mode} theme: ${JSON.stringify(palette)}`);
	}
	if (overflow > 0) {
		issues.push(`Page overflows by ${String(overflow)}px`);
	}
	const manual = incomplete.flatMap((rule) => rule.nodes.map((node) => `${rule.id}: ${node.target.join(" ")}`));
	const root = page.locator("#storybook-root");
	const icons = await root.evaluate(checkIcons);
	issues.push(...icons.issues);
	manual.push(...icons.manual);
	issues.push(...(await inspectCorners(root)), ...(await inspectSpacing(root)), ...(await inspectTints(root)));
	return { issues, manual };
};

const filename = ({ large, mode, rtl, width }: Profile) =>
	`${String(width)}-${mode}${rtl === true ? "-rtl" : ""}${large === true ? "-200" : ""}.png`;

const checkImages = (images: string[]) => {
	for (const path of images) {
		if (!statSync(path).size) {
			throw new Error(`Empty visual evidence: ${path}`);
		}
	}
};

// Measures each family's reference once per profile.
const readReferences = async (page: Page, base: string, profiles: readonly Profile[]) => {
	const found = new Map<string, Awaited<ReturnType<typeof measureReferences>>>();
	for (const profile of profiles) {
		const visit = async (id: string, name: string) =>
			open(page, `${base}iframe.html?viewMode=story&id=${id}`, name, profile);
		found.set(filename(profile), await measureReferences(page, visit));
	}
	return found;
};

interface Target {
	base: string;
	story: Story;
	folder: string;
	known: Awaited<ReturnType<typeof readReferences>>;
}

// One capture of a story with every check that runs on it.
const shoot = async (page: Page, { base, folder, known, story }: Target, profile: Profile) => {
	const { id, name, translated } = story;
	const { mode, rtl, width } = profile;
	const example = rtl === true ? translated : id;
	const url = `${base}iframe.html?viewMode=story&id=${example}`;
	const file = filename(profile);
	const root = page.locator("#storybook-root");
	const restore = async () => reveal(page, name);
	const reference = (family: string) => known.get(file)?.get(family);
	try {
		const quiet = await open(page, url, name, profile);
		await checkConsumer(page, name, rtl === true);
		await page.screenshot({ path: `${folder}/${file}`, fullPage: true, animations: "disabled" });
		const checks = await inspect(page, mode);
		checks.issues.push(...quiet, ...(await inspectFamilies(root, reference)));
		// Field states and hover insets on a phone and a desktop, overlays in both directions.
		if ([390, 1440].includes(width) || rtl === true) {
			checks.issues.push(...(await inspectBehavior(root, { all: rtl !== true, reference, restore })));
		}
		const states = [390, 1440].includes(width)
			? await captureStates(page, `${folder}/${file.slice(0, -4)}`, checks, restore)
			: [];
		// Draws the page as a browser without corner-shape would, so it runs after the other checks.
		await page.evaluate(dropCornerShape);
		checks.issues.push(...(await inspectCorners(root, true)));
		return { file, example, issues: [...new Set(checks.issues)], manual: checks.manual, states };
	} catch (error) {
		throw new Error(`Could not capture ${name}/${file} at ${url}`, { cause: error });
	}
};

const capture = async (page: Page, target: Omit<Target, "folder">, profiles: readonly Profile[]) => {
	const { name } = target.story;
	const folder = `reports/visual/${profiles === standard ? "all/" : ""}${name}`;
	rmSync(folder, { recursive: true, force: true });
	mkdirSync(folder, { recursive: true });
	const shots = [];
	for (const profile of profiles) {
		shots.push(await shoot(page, { ...target, folder }, profile));
	}
	writeFileSync(`${folder}/review.json`, JSON.stringify(shots, null, 2));
	gallery(folder, shots);
	compare(
		folder,
		profiles.map((profile) => ({ ...profile, file: filename(profile) })),
	);
	const images = shots.flatMap(({ file, states }) => [`${folder}/${file}`, ...states.flatMap((row) => row.files)]);
	checkImages(images);
	return {
		name,
		folder,
		images,
		manual: shots.flatMap(({ file, manual }) => manual.map((note) => `${file}: ${note}`)),
		errors: shots.flatMap(({ file, issues }) => issues.map((issue) => `${folder}/${file}: ${issue}`)),
	};
};

const publish = (evidence: Awaited<ReturnType<typeof capture>>[], output: string, full: boolean) => {
	const errors = evidence.flatMap((item) => item.errors);
	if (errors.length > 0) {
		throw new Error(errors.join("\n"));
	}
	if (full) {
		writeFileSync(output, JSON.stringify(evidence, null, 2));
	}
};

export const review = async (newPage: () => Promise<Page>, base: string, stories: Story[], selected?: string[]) => {
	const widths = checkWidths((path) => readFileSync(path));
	if (widths.length > 0) {
		throw new Error(widths.join("\n"));
	}
	const names = selected ?? stories.map((story) => story.name);
	if (names.length === 0) {
		throw new Error("Pass one or more exported component names, e.g. pnpm run visual Alert");
	}
	const chosen = names.map((name) => {
		const story = stories.find((entry) => entry.name === name);
		if (!story) {
			throw new Error(`Unknown component: ${name}`);
		}
		return story;
	});
	const profiles = selected ? samples : standard;
	const output = "reports/visual/all/evidence.json";
	if (!selected) {
		rmSync(output, { force: true });
	}
	const first = await newPage();
	const known = await readReferences(first, base, profiles).finally(async () => first.context().close());
	// A fresh context per story keeps each capture independent of the stories before it.
	const evidence = await inLanes(workers(1, 0.25), chosen, () => async (story) => {
		const page = await newPage();
		page.setDefaultTimeout(10000);
		try {
			return await capture(page, { base, story, known }, profiles);
		} finally {
			await page.context().close();
		}
	});
	process.stdout.write(`Captured ${String(names.length * profiles.length)} previews in reports/visual/.\n`);
	publish(evidence, output, selected === undefined);
};
