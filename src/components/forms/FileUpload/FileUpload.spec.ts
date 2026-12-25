import { resolve } from "node:path";

import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { buildSync } from "esbuild";
import { createElement as h } from "react";

import Field from "@/components/forms/Field";
import Input from "@/components/forms/Input";

import FileUpload from "./FileUpload";

// Synthetic drag events cannot invoke the browser's default file-input action.
const dropFile = async (page: Page, target: Locator, path: string) => {
	const session = await page.context().newCDPSession(page);
	const { x, y } = await target.evaluate((element) => {
		const rect = element.getBoundingClientRect();
		return { x: rect.right - 16, y: rect.top + rect.height / 2 };
	});
	const data = { dragOperationsMask: 1, files: [path], items: [] };
	for (const type of ["dragEnter", "dragOver", "drop"] as const) {
		await session.send("Input.dispatchDragEvent", { data, type, x, y });
	}
	await session.detach();
};

const attachFile = async (page: Page, chromium: boolean, theme: string | null) => {
	await openUI(
		page,
		h(Field, {
			label: "Attachments",
			help: "Choose or drop files here",
			children: (control) => h(FileUpload, { ...control, name: "files", multiple: true }),
		}),
		theme,
	);
	const target = page.getByLabel("Attachments");
	await checkTarget(target);
	await expect(target).toHaveAccessibleDescription("Choose or drop files here");
	const path = resolve("e2e/environment.html");
	if (chromium) {
		await dropFile(page, target, path);
	} else {
		await target.setInputFiles(path);
	}
	await expect(target).toHaveValue(/environment\.html$/u);
};

test("accepts files on the native input with and without scripts", async ({
	browserName,
	colorScheme,
	noScripts,
	page,
}) => {
	await attachFile(page, browserName === "chromium", colorScheme);
	await attachFile(noScripts, false, colorScheme);
	await expect(page.getByLabel("Attachments")).toBeEnabled();
});

const zone = (lang?: string) =>
	h(Field, {
		label: "Receipts",
		children: (control) =>
			h(FileUpload, { ...control, lang, multiple: true, name: "receipts" }, "Drop receipts here or choose files"),
	});

test("a drop zone hides the browser's own text and opens the picker from its hint", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	await openUI(page, zone("en"), colorScheme);
	const target = page.getByLabel("Receipts");
	await checkTarget(target);
	await expect(target).toHaveAccessibleDescription("Drop receipts here or choose files");
	await expect(target).toHaveCSS("font-size", "0px");
	// The hint lets clicks through to the input under it.
	const center = await page.getByText("Drop receipts here").evaluate((hint) => {
		const { height, width, x, y } = hint.getBoundingClientRect();
		return { x: x + width / 2, y: y + height / 2 };
	});
	const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.mouse.click(center.x, center.y)]);
	await chooser.setFiles(resolve("e2e/environment.html"));
	await expect(target).toHaveValue(/environment\.html$/u);
	await openUI(noScripts, zone("en"), colorScheme);
	const native = noScripts.getByLabel("Receipts");
	await native.setInputFiles(resolve("e2e/environment.html"));
	await expect(native).not.toHaveCSS("font-size", "0px");
	expect((await noScripts.getByText("Drop receipts here").boundingBox())?.y).toBeLessThan(
		(await native.boundingBox())?.y ?? 0,
	);
});

const choose = async (page: Page, colorScheme: string | null | undefined, names: string[]) => {
	await openUI(page, h("div", { id: "root" }), colorScheme);
	const bundle = buildSync({
		bundle: true,
		write: false,
		minify: true,
		stdin: {
			resolveDir: process.cwd(),
			contents: `import { createRoot } from 'react-dom/client';
				import { createElement } from 'react';
				import FileUpload from './src/components/forms/FileUpload';
				createRoot(document.getElementById('root')).render(createElement(FileUpload, {
					'aria-label': 'Receipts', dir: 'rtl', lang: 'ar', listLabel: 'Selected receipts', multiple: true,
					maxSize: 1000, removeLabel: (file) => 'Remove ' + file.name,
					sizeError: (file) => file.name + ' is over 1 kB.',
				}, 'Drop receipts here'));`,
		},
	});
	for (const file of bundle.outputFiles) {
		await page.addScriptTag({ content: file.text });
	}
	const target = page.getByLabel("Receipts", { exact: true });
	await target.setInputFiles(
		names.map((name) => ({ name, mimeType: "application/pdf", buffer: Buffer.alloc(1500) })),
	);
	return { rows: page.getByRole("list", { name: "Selected receipts" }).getByRole("listitem"), target };
};

test("React lists picked files and moves focus as each one is removed", async ({ colorScheme, page }) => {
	const names = ["a-very-long-receipt-name-from-the-scanner-2026-03-31.pdf", "b.pdf"];
	const { rows, target } = await choose(page, colorScheme, names);
	await expect(rows).toHaveCount(2);
	await expect(rows.first()).toContainText("كيلوبايت");
	// Only the first error is announced, but every file's error looks the same, unlike the size line.
	const [errors, size] = [rows.getByText(/is over 1 kB/u), rows.first().locator("small").first()];
	await expect(errors.first()).toHaveRole("alert");
	await expect(errors.last()).not.toHaveRole("alert");
	const style = (shown: Locator) =>
		shown.evaluate((element) => [getComputedStyle(element).color, getComputedStyle(element).fontWeight]);
	expect(await style(errors.last())).toEqual(await style(errors.first()));
	expect((await style(errors.last()))[1]).not.toBe((await style(size))[1]);
	const first = page.getByRole("button", { name: /^Remove a-very-long/u });
	await checkTarget(first);
	await first.focus();
	await page.keyboard.press("Enter");
	await checkFocus(page.getByRole("button", { name: "Remove b.pdf" }));
	expect(await target.evaluate((input: HTMLInputElement) => input.files?.length)).toBe(1);
	await page.keyboard.press("Enter");
	await expect(target).toBeFocused();
	await expect(rows).toHaveCount(0);
});

test("file names and sizes stay whole on a phone at 200% text", async ({ colorScheme, page }) => {
	const { rows } = await choose(page, colorScheme, ["receipt.pdf"]);
	await enlarge(page, 320);
	await expect(rows).toContainText("is over 1 kB.");
	expect(await brokenWords(rows)).toEqual([]);
	const [row, text] = await Promise.all([bounds(rows), bounds(rows.locator("div").first())]);
	expect(text.left - row.left, "The text has the same room on both sides").toBeCloseTo(row.right - text.right, 0);
});

test("a native file field is as high as its button needs", async ({ colorScheme, page }) => {
	await openUI(page, h(Input, { "aria-label": "Receipt", type: "file" }), colorScheme);
	const field = page.getByLabel("Receipt");
	const height = async () => (await bounds(field)).height;
	const usual = await height();
	await field.evaluate((input) => {
		input.style.lineHeight = "inherit";
	});
	expect(usual, "Its line is no taller than the text around it").toBeCloseTo(await height(), 0);
});
