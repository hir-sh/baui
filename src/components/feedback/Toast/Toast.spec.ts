import { bounds, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement } from "react";

import Button from "@/components/actions/Button";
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

test("a message leaves the bottom navigation clear and never passes the top of the screen", async ({
	colorScheme,
	page,
}) => {
	const dock = createElement(
		Navbar,
		{ position: "bottom", "aria-label": "Store" },
		createElement("a", { href: "#orders" }, "Orders"),
	);
	const message = "The report wasn’t sent. Check the connection, then send it again from the reports page.";
	const toast = createElement(Toast, { dismissLabel: "Dismiss", tone: "error" }, message);
	await openUI(page, createElement(Shell, null, dock, toast), colorScheme);
	const status = page.getByRole("status");
	const nav = page.getByRole("navigation");
	const checkPlace = async () => {
		await expect(status).toBeInViewport({ ratio: 1 });
		expect((await bounds(status)).bottom).toBeLessThan((await bounds(nav)).top);
	};
	await checkPlace();
	// Large text on a small phone leaves less room than the message needs, so it scrolls.
	await enlarge(page);
	await page.setViewportSize({ width: 375, height: 667 });
	await checkPlace();
});

// The browser applies a pointer move with its next frame. Wait for it before the clock jumps, so a busy machine
// cannot run the countdown out first.
const settlePointer = async (toast: Locator, over: boolean) => {
	await expect.poll(() => toast.evaluate((element) => element.matches(":hover"))).toBe(over);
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
				actions: h("button", { type: "button" }, "Undo"),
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

// The queue lives outside React, like an app's request handler that shows a message.
const mountQueue = (page: Page, colorScheme: string | null | undefined, props = "") =>
	mountUI(
		page,
		`import { createToasts, Toast } from "./src";
		window.toasts = createToasts();
		const save = () => window.toasts.show("Order archived", {
			action: { label: "Undo", onAction: () => window.toasts.show("Order restored", { tone: "success" }) },
		});
		render(h("div", null,
			h("button", { type: "button", onClick: save }, "Archive"),
			h(Toast, { dismissLabel: "Dismiss", toasts: window.toasts, ${props} }),
			h("a", { href: "#help" }, "Help"),
		));`,
		colorScheme,
	);

test("a message from outside React returns focus after its action", async ({ colorScheme, page }) => {
	// The message has to outlast the checks on a busy machine.
	await mountQueue(page, colorScheme, "duration: 60000");
	const archive = page.getByRole("button", { name: "Archive" });
	const toast = page.getByRole("status");
	await archive.focus();
	await page.keyboard.press("Enter");
	await expect(toast).toContainText("Order archived");
	await page.keyboard.press("Tab");
	await expect(toast.getByRole("button", { name: "Undo" })).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(toast).toHaveText("Order restored");
	await expect(archive).toBeFocused();
	await checkState(page);
	await toast.getByRole("button", { name: "Dismiss" }).focus();
	await page.keyboard.press("Enter");
	await expect(toast).toBeEmpty();
	await expect(archive).toBeFocused();
});

test("the count runs on once keyboard focus leaves the toast", async ({ colorScheme, page }) => {
	await page.clock.install({ time: new Date("2026-01-05T09:00:00Z") });
	await page.clock.pauseAt(new Date("2026-01-05T09:01:00Z"));
	await mountQueue(page, colorScheme, "duration: 800");
	const toast = page.getByRole("status");
	await page.getByRole("button", { name: "Archive" }).focus();
	await page.keyboard.press("Enter");
	await expect(toast).toContainText("Order archived");
	await page.keyboard.press("Tab");
	await expect(toast.getByRole("button", { name: "Undo" })).toBeFocused();
	await page.clock.runFor(5000);
	await expect(toast).toContainText("Order archived");
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await expect(toast.getByRole("button", { name: "Dismiss" })).not.toBeFocused();
	await page.clock.runFor(799);
	await expect(toast).toContainText("Order archived");
	await page.clock.runFor(1);
	await expect(toast).toBeEmpty();
	await page.clock.resume();
});

test("each tone has its own symbol beside the message", async ({ colorScheme, page }) => {
	const tones = ["info", "success", "warning", "error"] as const;
	const toasts = tones.map((tone) =>
		createElement(Toast, { key: tone, tone, style: { position: "static" } }, "The report wasn't sent"),
	);
	await openUI(page, createElement("div", null, toasts), colorScheme);
	const symbols = await page.locator(".baui-toast-message").evaluateAll((messages) =>
		messages.map((message) => {
			const { backgroundColor, height, maskImage, width } = getComputedStyle(message, "::before");
			const toast = message.closest("output");
			const shown = toast !== null && backgroundColor !== getComputedStyle(toast).backgroundColor;
			return { maskImage, shown, size: [width, height] };
		}),
	);
	expect(symbols).toHaveLength(4);
	for (const { shown, size } of symbols) {
		expect({ shown, size }).toEqual({ shown: true, size: ["20px", "20px"] });
	}
	const images = new Set(symbols.map(({ maskImage }) => maskImage));
	expect(images.size).toBe(4);
	expect(images).not.toContain("none");
});

test("large text on a phone gets a row of its own, and alone it has even sides", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 375, height: 800 });
	const toast = (props: object) => openUI(page, createElement(Toast, props, "Product saved"), colorScheme);
	await toast({ dismissLabel: "Dismiss", tone: "success" });
	const message = page.getByText("Product saved");
	const dismiss = page.getByRole("button", { name: "Dismiss" });
	const gap = async () => (await bounds(dismiss)).top - (await bounds(message)).bottom;
	expect(await gap()).toBeLessThan(0);
	await enlarge(page);
	expect(await gap()).toBeGreaterThanOrEqual(0);
	expect(await brokenWords(message)).toEqual([]);
	await toast({});
	await enlarge(page);
	const [box, text] = [await bounds(page.getByRole("status")), await textBounds(message)];
	expect(box.right - text.right).toBeCloseTo(text.left - box.left, 0);
});

test("a failure on a small phone keeps its words and buttons whole and the action below the message", async ({
	colorScheme,
	page,
}) => {
	const actions = createElement(Button, { variant: "secondary" }, "Try again");
	const message = "The report wasn’t sent. Check the connection.";
	const toast = createElement(Toast, { actions, dismissLabel: "Dismiss", tone: "error" }, message);
	await openUI(page, createElement("div", { dir: "rtl" }, toast), colorScheme);
	const status = page.getByRole("status");
	await page.setViewportSize({ width: 375, height: 667 });
	const [text, retry] = [await textBounds(page.getByText(message)), page.getByRole("button", { name: "Try again" })];
	expect((await bounds(retry)).top).toBeGreaterThanOrEqual(text.bottom);
	expect((await bounds(retry)).right).toBeCloseTo(text.right, 0);
	await enlarge(page);
	await page.setViewportSize({ width: 375, height: 667 });
	expect(await brokenWords(status)).toEqual([]);
	const box = await bounds(status);
	const button = await bounds(page.getByRole("button", { name: "Dismiss" }));
	expect(button.bottom).toBeLessThanOrEqual(box.bottom);
	expect(box.top).toBeGreaterThanOrEqual(0);
});

test("a message fades in only where motion is welcome and ends in full view", async ({ colorScheme, page }) => {
	await mountQueue(page, colorScheme, "duration: 60000");
	const running = await page.evaluate(async () => {
		document.querySelector("button")?.click();
		await new Promise((resolve) => {
			requestAnimationFrame(resolve);
		});
		return document.querySelector("output")?.getAnimations().length ?? 0;
	});
	const reduced = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
	expect(running > 0).toBe(!reduced);
	await expect(page.getByRole("status")).toHaveCSS("opacity", "1");
});
