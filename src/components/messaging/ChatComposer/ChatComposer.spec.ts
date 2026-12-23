import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import Kbd from "@/components/foundations/Kbd";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import Panel from "@/components/layout/Panel";

import ChatComposer from "./ChatComposer";

// The frame around the field, the attachments and the buttons draws the field's states.
const frameOf = (field: Locator) => field.locator("..");
const checkRing = async (field: Locator) => {
	await expect(frameOf(field)).toHaveCSS("outline-style", "solid");
	await expect(frameOf(field)).toHaveCSS("outline-width", "2px");
	await expect(field).toHaveCSS("outline-style", "none");
};

test("posts multiline messages to the form action without hydration", async ({ colorScheme, noScripts, page }) => {
	const form = h(
		ChatComposer,
		{ action: "/reply", method: "post", field: { name: "message", required: true }, label: "Reply" },
		h("button", { type: "submit" }, "Send"),
	);
	for (const browser of [noScripts, page]) {
		await browser.route("**/reply", (route) => route.fulfill({ status: 204 }));
		await openUI(browser, form, colorScheme);
		await browser.bringToFront();
		const input = browser.getByRole("textbox", { name: "Reply" });
		await browser.keyboard.press("Tab");
		await expect(input).toBeFocused();
		await checkRing(input);
		await input.fill("Hi\nKit");
		const request = browser.waitForRequest("**/reply");
		await browser.getByRole("button", { name: "Send" }).press("Enter");
		const post = await request;
		expect(post.method()).toBe("POST");
		expect(post.postData()).toBe("message=Hi%0D%0AKit");
	}
});

test("a closed conversation disables the reply and its actions with or without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const form = h(
		ChatComposer,
		{ disabled: true, field: { name: "message" }, hint: "This conversation is closed.", label: "Reply" },
		h("button", { type: "submit" }, "Send"),
	);
	for (const browser of [noScripts, page]) {
		await openUI(browser, form, colorScheme);
		const field = browser.getByRole("textbox", { name: "Reply" });
		await expect(field).toBeDisabled();
		await expect(field).toHaveAccessibleDescription("This conversation is closed.");
		await expect(browser.getByRole("button", { name: "Send" })).toBeDisabled();
	}
});

test("holds the field and its buttons in one line that grows with the text", async ({ colorScheme, page }) => {
	const composer = (width: string, label: string) =>
		h(
			"div",
			{ style: { maxWidth: width } },
			h(
				ChatComposer,
				{
					field: { name: "message", maxLength: 80 },
					label,
					remaining: (left: number) => `${String(left)} left`,
				},
				h("button", { type: "button" }, h(VisuallyHidden, null, `Attach ${label}`), "+"),
				h("button", { type: "submit" }, h(VisuallyHidden, null, `Send ${label}`), "Go"),
			),
		);
	await openUI(page, h("div", null, composer("21rem", "Wide"), composer("13rem", "Slim")), colorScheme);
	const measure = async (label: string, index: number) => {
		const input = page.getByRole("textbox", { name: label });
		const [frame, field, attach, send, count] = await Promise.all([
			bounds(frameOf(input)),
			bounds(input),
			bounds(page.getByRole("button", { name: `Attach ${label}` })),
			bounds(page.getByRole("button", { name: `Send ${label}` })),
			bounds(page.getByText("80 left").nth(index)),
		]);
		expect(count.top).toBeGreaterThan(frame.bottom);
		expect(count.right).toBeCloseTo(frame.right, 0);
		// The send button ends the frame with the same space at its side and below.
		expect(frame.right - send.right).toBeCloseTo(frame.bottom - send.bottom, 0);
		return { attach, field, frame, send };
	};
	const slim = await measure("Slim", 1);
	// Without room beside the text the buttons take a row below it.
	expect(slim.send.top).toBeGreaterThanOrEqual(slim.field.bottom);
	expect(slim.frame.width - slim.field.width).toBeLessThan(12);
	const field = page.getByRole("textbox", { name: "Wide" });
	const sizing = await field.evaluate(() => CSS.supports("field-sizing", "content"));
	await expect(field).toHaveCSS("resize", sizing ? "none" : "vertical");
	const wide = await measure("Wide", 0);
	expect(wide.field.right).toBeLessThanOrEqual(wide.attach.left);
	expect(wide.attach.right).toBeLessThan(wide.send.left);
	// One line of text is as tall as the buttons. Browsers that cannot grow the field start with more.
	expect(sizing ? wide.frame.height : 56).toBeCloseTo(56, 0);
	await field.fill("One\nTwo\nThree\nFour");
	const grown = (await bounds(frameOf(field))).height;
	expect(sizing ? grown > wide.frame.height : grown === wide.frame.height).toBe(true);
	await field.fill("A line\n".repeat(40));
	expect((await bounds(field)).height).toBeLessThanOrEqual(192);
});

const look = (field: Locator) =>
	frameOf(field).evaluate((element) => {
		const { backgroundColor, borderTopColor, outlineColor, outlineStyle } = getComputedStyle(element);
		return { edge: borderTopColor, fill: backgroundColor, ring: outlineStyle, tint: outlineColor };
	});

// Forced colors paint every fill as the canvas and keep every edge, so there an error has a dashed ring.
const checkLooks = async (page: Page, open: Locator, wrong: Locator, closed: Locator) => {
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	const [rest, error, off] = await Promise.all([look(open), look(wrong), look(closed)]);
	expect([rest.ring, error.ring, off.ring]).toEqual(["none", forced ? "dashed" : "solid", "none"]);
	await open.focus();
	await checkRing(open);
	const focused = await look(open);
	if (!forced) {
		expect(new Set([rest.fill, focused.fill, off.fill]).size).toBe(3);
		expect(error.tint).not.toBe(focused.tint);
		expect(off.edge).toBe("rgba(0, 0, 0, 0)");
	}
};

test("the frame shows focus with a new fill, an error in its own color and a closed field without an edge", async ({
	colorScheme,
	page,
}) => {
	const field = (label: string, props: object, disabled = false) =>
		h(
			ChatComposer,
			{ disabled, field: { name: label, ...props }, label },
			h("button", { type: "submit" }, `Send ${label}`),
		);
	const forms = [
		field("Open", {}),
		field("Wrong", { "aria-invalid": true, defaultValue: "Hi" }),
		field("Closed", {}, true),
	];
	await openUI(page, h(Panel, null, ...forms), colorScheme);
	const input = (name: string) => page.getByRole("textbox", { name });
	await checkLooks(page, input("Open"), input("Wrong"), input("Closed"));
	await expect(input("Closed")).toBeDisabled();
});

test("help that names keys shows only where people have a keyboard and still describes the field", async ({
	colorScheme,
	page,
}) => {
	const form = h(
		ChatComposer,
		{ field: { name: "message" }, hint: h("span", null, h(Kbd, null, "Enter"), " sends"), label: "Reply" },
		h("button", { type: "submit" }, "Send"),
	);
	await openUI(page, form, colorScheme);
	const touch = await page.evaluate(() => matchMedia("(hover: none) and (pointer: coarse)").matches);
	await expect(page.getByText("sends")).toBeVisible({ visible: !touch });
	await expect(page.getByRole("textbox")).toHaveAccessibleDescription("Enter sends");
});
