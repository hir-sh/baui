import type { Page } from "@playwright/test";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { libraryCSS } from "../tools/styles.ts";

const styles = libraryCSS();

export const openUI = async (page: Page, node: ReactNode, colorScheme?: string | null) => {
	const theme = colorScheme === "dark" ? "dark" : "light";
	const body = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Workspace</title><style>${styles} body{margin:0} main.baui{padding:var(--baui-space-16);background:var(--baui-panel);min-height:100dvh}</style></head><body><main class="baui" data-theme="${theme}"><h1>Workspace</h1>${renderToStaticMarkup(node)}</main></body></html>`;
	await page.route("https://fixture.test/", (route) => route.fulfill({ body, contentType: "text/html" }));
	await page.goto("https://fixture.test/");
};
