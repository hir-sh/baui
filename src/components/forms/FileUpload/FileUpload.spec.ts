import { resolve } from "node:path";

import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import Field from "@/components/forms/Field";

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
