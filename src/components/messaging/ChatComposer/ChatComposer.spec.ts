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
