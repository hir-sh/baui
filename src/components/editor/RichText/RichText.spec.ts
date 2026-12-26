import { activate } from "@e2e/activateChoice";
import { bounds } from "@e2e/bounds";
import { surface } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { mountEditor, sent } from "@e2e/setups/editor";
import { openUI } from "@e2e/ui";
import { labels } from "@tests/editor/labels";
import { createElement as h } from "react";

import RichText from "./RichText";

test("without scripts it is a field with the HTML", async ({ colorScheme, noScripts, page }) => {
	const field = h(
		"form",
		{ action: "/save" },
		h("label", { htmlFor: "body" }, "Article"),
		h(RichText, { defaultValue: "<p>One</p>", id: "body", labels, name: "body", required: true }),
		h("button", { type: "submit" }, "Send"),
	);
	for (const view of [noScripts, page]) {
		await openUI(view, field, colorScheme);
		const text = view.getByRole("textbox", { name: "Article" });
		await expect(text).toHaveValue("<p>One</p>");
		await text.fill("<p>Two</p>");
		await expect(text).toHaveValue("<p>Two</p>");
		expect((await bounds(text)).height).toBeGreaterThan(150);
	}
	const request = noScripts.waitForRequest(/save/u);
	await noScripts.route(/save/u, (route) => route.fulfill({ body: "Saved", contentType: "text/html" }));
	await noScripts.getByRole("button", { name: "Send" }).click();
	expect(new URL((await request).url()).searchParams.get("body")).toBe("<p>Two</p>");
});

test("a form asks for a missing text and then sends its HTML", async ({ colorScheme, hasTouch, page }) => {
	const text = await mountEditor(page, colorScheme, "", {
		around: `h("form", { onSubmit: (event) => { event.preventDefault(); document.title = new FormData(event.target).get("body"); } },
			editor, h("button", { type: "submit" }, "Send"), h("button", { type: "reset" }, "Reset"))`,
		props: 'placeholder: "Write here", required: true',
	});
	await expect(text).toHaveAttribute("aria-required", "true");
	const send = page.getByRole("button", { name: "Send" });
	await activate(send, hasTouch);
	await expect(text).toBeFocused();
	await expect(page).toHaveTitle("Workspace");
	await page.keyboard.type("One");
	await activate(send, hasTouch);
	await expect(page).toHaveTitle("<p>One</p>");
	await activate(page.getByRole("button", { name: "Reset" }), hasTouch);
	await expect(sent(page)).toHaveValue("");
	await expect(text).toHaveText("");
});

test("it has the edge of a field inside a panel, and shows an error", async ({ colorScheme, page }) => {
	const around = (invalid: boolean) =>
		`h(Panel, null, h("label", { htmlFor: "body" }, "Short version"), h(RichText, { id: "body", labels, "aria-invalid": ${String(invalid)} }))`;
	await mountEditor(page, colorScheme, "", { around: around(false) });
	const frame = page.locator(".baui-rich-text");
	await expect(frame).toHaveCSS("border-top-width", "1px");
	const rest = await surface(frame, ["outline-style"]);
	expect(rest).toEqual({ "outline-style": "none" });
	await page.getByText("Short version").click();
	await expect(page.getByRole("textbox", { name: "Short version" })).toBeFocused();
	await expect(frame).toHaveCSS("outline-style", "solid");
	await checkState(page);
	await mountEditor(page, colorScheme, "", { around: around(true) });
	await expect(page.getByRole("textbox", { name: "Short version" })).toHaveAttribute("aria-invalid", "true");
	await expect(frame).toHaveCSS("outline-style", "solid");
});

test("the edge around the text shows on every side while people write, also beside the bar", async ({
	colorScheme,
	page,
}) => {
	const text = await mountEditor(page, colorScheme, "<p>One</p>");
	const frame = await bounds(page.locator(".baui-rich-text"));
	const [middle, side] = [Math.round(frame.left + frame.width / 2), Math.round(frame.top + frame.height / 2)];
	const sides = async () => [
		await painted(page, middle, Math.round(frame.top) - 1),
		await painted(page, Math.round(frame.left) - 1, side),
	];
	const [canvas] = await sides();
	await text.focus();
	const [top, start] = await sides();
	expect(top).toBe(start);
	expect(top).not.toBe(canvas);
});
