import { bounds } from "@e2e/bounds";
import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import ChatComposer from "./ChatComposer";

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
		await checkFocus(input);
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

test("keeps send beside the field, grows the field without a grip and stacks in a narrow panel", async ({
	colorScheme,
	page,
}) => {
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
				h("button", { type: "submit" }, `Send ${label}`),
			),
		);
	await openUI(page, h("div", null, composer("40rem", "Wide"), composer("15rem", "Narrow")), colorScheme);
	const place = async (label: string) => ({
		field: await bounds(page.getByRole("textbox", { name: label })),
		send: await bounds(page.getByRole("button", { name: `Send ${label}` })),
		count: await bounds(page.getByText("80 left").nth(label === "Wide" ? 0 : 1)),
	});
	const wide = await place("Wide");
	expect(wide.send.left).toBeGreaterThan(wide.field.right);
	expect(Math.round(wide.send.bottom)).toBe(Math.round(wide.field.bottom));
	expect(Math.round(wide.count.right)).toBe(Math.round(wide.send.right));
	const narrow = await place("Narrow");
	expect(narrow.send.top).toBeGreaterThan(narrow.field.bottom);
	const field = page.getByRole("textbox", { name: "Wide" });
	const sizing = await field.evaluate(() => CSS.supports("field-sizing", "content"));
	await expect(field).toHaveCSS("resize", sizing ? "none" : "vertical");
	const before = wide.field.height;
	await field.fill("One\nTwo\nThree\nFour");
	const after = (await bounds(field)).height;
	expect(sizing ? after > before : after === before).toBe(true);
});
