import { checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement } from "react";

import Shell from "@/components/layout/Shell";
import Navbar from "@/components/navigation/Navbar";

import Toast from "./Toast";

test("feedback stays inside the viewport until the message is cleared", async ({ colorScheme, page }) => {
	const text = "The daily report is ready. Find it in your downloads.";
	await openUI(page, createElement(Toast, null, text), colorScheme);
	const toast = page.getByRole("status");
	await expect(toast).toHaveCSS("position", "fixed");
	await expect(toast).toBeInViewport({ ratio: 1 });
	await checkState(page);
	await toast.evaluate((node) => {
		node.replaceChildren();
	});
	await expect(toast).toBeEmpty();
	await expect(toast).toHaveCSS("position", "static");
});

test("a confirmation leaves the bottom navigation clear", async ({ colorScheme, page }) => {
	const dock = createElement(
		Navbar,
		{ position: "bottom", "aria-label": "Store" },
		createElement("a", { href: "#orders" }, "Orders"),
	);
	await openUI(page, createElement(Shell, null, dock, createElement(Toast, null, "Report sent")), colorScheme);
	const status = page.getByRole("status");
	const nav = page.getByRole("navigation");
	await expect(status).toBeInViewport({ ratio: 1 });
	expect(await status.evaluate((node) => node.getBoundingClientRect().bottom)).toBeLessThan(
		await nav.evaluate((node) => node.getBoundingClientRect().top),
	);
});

// The browser applies a pointer move with its next frame, and React then applies the hold in a task
// of its own. Wait for both before the clock jumps, so a busy machine cannot run the countdown out first.
// The paused clock freezes the scheduler's time, so React finishes that work in one task.
const settlePointer = async (toast: Locator, over: boolean) => {
	await expect.poll(() => toast.evaluate((element) => element.matches(":hover"))).toBe(over);
	await toast.evaluate(
		() =>
			new Promise((resolve) => {
				const channel = new MessageChannel();
				channel.port1.onmessage = resolve;
				channel.port2.postMessage(null);
			}),
	);
};

test("a queue advances on its own and waits under the pointer or keyboard focus", async ({ colorScheme, page }) => {
	// Time flows after install. Pause it so only runFor moves the countdown.
	await page.clock.install({ time: new Date("2026-01-05T09:00:00Z") });
	await page.clock.pauseAt(new Date("2026-01-05T09:01:00Z"));
	await mountUI(
		page,
		`import { useState } from "react";
		import Toast from "./src/components/feedback/Toast";
		const App = () => {
			const [queue, setQueue] = useState(["Order archived", "Report sent", "Export ready", "Invoice paid"]);
			return h(Toast, {
				action: h("button", { type: "button" }, "Undo"),
				dismissLabel: "Dismiss",
				duration: 800,
				onDismiss: () => setQueue(([, ...rest]) => rest),
			}, queue[0]);
		};
		render(h(App));`,
		colorScheme,
	);
	const toast = page.getByRole("status");
	await expect(toast).toContainText("Order archived");
	await checkTarget(toast.getByRole("button", { name: "Dismiss" }));
	await toast.hover();
	await settlePointer(toast, true);
	await page.clock.runFor(5000);
	await expect(toast).toContainText("Order archived");
	await page.mouse.move(0, 0);
	await settlePointer(toast, false);
	await page.clock.runFor(799);
	await expect(toast).toContainText("Order archived");
	await page.clock.runFor(1);
	await expect(toast).toContainText("Report sent");
	await page.keyboard.press("Tab");
	await expect(toast.getByRole("button", { name: "Undo" })).toBeFocused();
	await page.clock.runFor(5000);
	await expect(toast).toContainText("Report sent");
	await page.keyboard.press("Tab");
	await page.keyboard.press("Enter");
	await expect(toast).toContainText("Export ready");
	await page.clock.runFor(5000);
	await expect(toast).toContainText("Export ready");
	// Focus from a mouse click is not keyboard focus, so it lets the next message time out.
	await page.keyboard.press("Tab");
	await toast.getByRole("button", { name: "Dismiss" }).click();
	await expect(toast).toContainText("Invoice paid");
	await page.mouse.move(0, 0);
	await settlePointer(toast, false);
	await page.clock.runFor(799);
	await expect(toast).toContainText("Invoice paid");
	await page.clock.runFor(1);
	await expect(toast).toBeEmpty();
	// The shared accessibility check after each test needs running timers.
	await page.clock.resume();
});
