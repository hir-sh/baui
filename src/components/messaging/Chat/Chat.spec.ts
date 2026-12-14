import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import ChatComposer from "@/components/messaging/ChatComposer";
import ChatLog from "@/components/messaging/ChatLog";
import ChatMessage from "@/components/messaging/ChatMessage";

import Chat from "./Chat";

test("shows the conversation and composer together inside a compact panel", async ({ colorScheme, page }) => {
	const composer = h(
		ChatComposer,
		{ field: { name: "reply" }, label: "Nachricht eingeben" },
		h("button", null, "Senden"),
	);
	const panel = h(
		Chat,
		{ "aria-labelledby": "customer", lang: "de", style: { maxWidth: "21rem" } },
		h("h2", { id: "customer" }, "Kundenservice"),
		h(ChatLog, { "aria-label": "Verlauf" }, h(ChatMessage, { sender: "Noa" }, "Wann kann ich mein Rad abholen?")),
		composer,
	);
	await openUI(page, panel, colorScheme);
	const region = page.getByRole("region", { name: "Kundenservice" });
	await expect(region.getByRole("log")).toContainText("Wann kann ich");
	await checkTarget(region.getByRole("textbox", { name: "Nachricht eingeben" }));
	await checkTarget(region.getByRole("button", { name: "Senden" }));
});
