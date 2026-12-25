import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";

import { createToasts, Toast } from "@/index";

import { button, focus, live, open, press, wait } from "./queue";

it("shows messages from any code one after the other for six seconds each", () => {
	const toasts = createToasts();
	toasts.show("Order shipped");
	render(<Toast toasts={toasts} />);
	expect(live()).toHaveTextContent("Order shipped");
	act(() => {
		toasts.show("Report sent");
	});
	expect(live()).toHaveTextContent(/^Order shipped$/u);
	wait(5999);
	expect(live()).toHaveTextContent("Order shipped");
	wait(1);
	expect(live()).toHaveTextContent(/^Report sent$/u);
	wait(6000);
	expect(live()).toBeEmptyDOMElement();
});

it("takes the time on screen from the message, then from the Toast", () => {
	const { show } = open({ duration: 1000 });
	show("Order shipped", { duration: 3000 });
	show("Report sent");
	show("Offline", { duration: Infinity });
	show("Stock saved");
	wait(2999);
	expect(live()).toHaveTextContent("Order shipped");
	wait(1);
	expect(live()).toHaveTextContent("Report sent");
	wait(1000);
	expect(live()).toHaveTextContent("Offline");
	wait(3_600_000);
	expect(live()).toHaveTextContent("Offline");
	press("Dismiss");
	expect(live()).toHaveTextContent("Stock saved");
});

it("keeps a message that is to stay for months, although browsers run so long a timer at once", () => {
	const { show } = open();
	show("Offline", { duration: 2_147_483_647 });
	show("Read only", { duration: 2_147_483_648 });
	wait(2_147_483_646);
	expect(live()).toHaveTextContent("Offline");
	wait(1);
	expect(live()).toHaveTextContent("Read only");
	wait(2_147_483_647);
	expect(live()).toHaveTextContent("Read only");
});

it("announces a repeated message again at once and for its full time", () => {
	const { show } = open({ duration: 1000 });
	show("Stock saved", { tone: "success" });
	const first = screen.getByText("Stock saved");
	wait(900);
	show("Stock saved", { tone: "success" });
	expect(screen.getByText("Stock saved")).not.toBe(first);
	wait(999);
	expect(live()).toHaveTextContent("Stock saved");
	wait(1);
	expect(live()).toBeEmptyDOMElement();
});

it("keeps messages apart that differ in words, tone or action", () => {
	const { show, toasts } = open();
	const archived = (id: string) => ({ action: { label: "Undo", onAction: () => id } });
	const seen: unknown[] = [];
	show("Saved");
	show("Saved", { tone: "success" });
	show("Sent", { tone: "success" });
	show("Sent", archived("1047"));
	show("Sent", archived("1048"));
	show("Sent");
	show("Sent");
	while (live().hasChildNodes()) {
		const message = toasts.current();
		seen.push([message?.message, message?.tone, message?.action?.onAction()]);
		press("Dismiss");
	}
	expect(seen).toEqual([
		["Saved", undefined, undefined],
		["Saved", "success", undefined],
		["Sent", "success", undefined],
		["Sent", undefined, "1047"],
		["Sent", undefined, "1048"],
		["Sent", undefined, undefined],
	]);
});

it("takes back one message or all of them", () => {
	const onDismiss = vi.fn();
	const { show, toasts } = open({ onDismiss });
	const nothing = show("");
	expect(toasts.current()).toBeUndefined();
	const uploading = show("Uploading");
	const waiting = show("Checking the file");
	show("Upload ready");
	act(nothing);
	act(waiting);
	act(uploading);
	act(uploading);
	expect(live()).toHaveTextContent("Upload ready");
	show("Report sent");
	focus("Save");
	focus("Dismiss");
	act(toasts.clear);
	expect(live()).toBeEmptyDOMElement();
	expect(button("Save")).toHaveFocus();
	expect(onDismiss).not.toHaveBeenCalled();
});

it("removes the message before its action runs", () => {
	const { show, toasts } = open();
	const restore = () => {
		expect(toasts.current()).toBeUndefined();
		show("Order restored");
	};
	show(<b>Order archived</b>, { action: { label: "Undo", onAction: restore } });
	expect(live().querySelector("b")).toHaveTextContent("Order archived");
	press("Undo");
	expect(live()).toHaveTextContent(/^Order restored$/u);
});

it("replaces the Toast's own message, action and tone while a queued one shows", () => {
	const onDismiss = vi.fn();
	const own = { action: <button type="button">Retry</button>, children: "Not sent", onDismiss };
	const { show } = open({ ...own, tone: "error" });
	expect(live()).toHaveTextContent("Not sentRetry");
	expect(live()).toHaveAttribute("data-tone", "error");
	show("Stock saved");
	expect(live()).toHaveTextContent(/^Stock saved$/u);
	expect(live()).not.toHaveAttribute("data-tone");
	press("Dismiss");
	show("Order shipped", { tone: "success" });
	expect(live()).toHaveAttribute("data-tone", "success");
	press("Dismiss");
	expect(live()).toHaveTextContent("Not sentRetry");
	expect(onDismiss).not.toHaveBeenCalled();
	press("Dismiss");
	expect(onDismiss).toHaveBeenCalledOnce();
});

it("never renders a message on the server, where requests share the store", () => {
	const toasts = createToasts();
	toasts.show("Order shipped");
	expect(renderToString(<Toast toasts={toasts} />)).toBe('<output data-theme="dark" class="baui-toast"></output>');
});

it("stops telling a listener that left", () => {
	const toasts = createToasts();
	const listener = vi.fn();
	const stop = toasts.subscribe(listener);
	toasts.show("Order shipped");
	expect(listener).toHaveBeenCalledOnce();
	stop();
	toasts.clear();
	expect(listener).toHaveBeenCalledOnce();
});

it("follows only the store it was given last", () => {
	const [first, second] = [createToasts(), createToasts()];
	const { rerender } = render(<Toast toasts={first} />);
	rerender(<Toast toasts={second} />);
	act(() => {
		first.show("Order shipped");
	});
	expect(live()).toBeEmptyDOMElement();
	act(() => {
		second.show("Report sent");
	});
	expect(live()).toHaveTextContent("Report sent");
	rerender(<Toast />);
	expect(live()).toBeEmptyDOMElement();
});
