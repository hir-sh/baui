import process from "node:process";

import type { Page } from "@playwright/test";
import { build } from "esbuild";
import { createElement } from "react";

import { openUI } from "./ui.ts";

// Render with React in the page for behavior that needs scripts. The code imports components
// from ./src and passes an element to render(). h is React's createElement.
export const mountUI = async (page: Page, code: string, colorScheme?: string | null) => {
	await openUI(page, createElement("div", { id: "root" }), colorScheme);
	const { outputFiles } = await build({
		bundle: true,
		format: "iife",
		write: false,
		stdin: {
			resolveDir: process.cwd(),
			contents: `import { createElement as h } from "react";
				import { flushSync } from "react-dom";
				import { createRoot } from "react-dom/client";
				const root = createRoot(document.getElementById("root"));
				const render = (node) => flushSync(() => root.render(node));
				${code}`,
		},
	});
	await page.addScriptTag({ content: outputFiles.map((file) => file.text).join("\n") });
};
