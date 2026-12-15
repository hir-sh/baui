import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import CopyButton from "./CopyButton";

const key = "key_7f3a9c21e8b4";
const labels = { copiedLabel: "Copied", failedLabel: "Copy failed", value: key };
const writeText = vi.fn<(text: string) => Promise<void>>();
const status = () => screen.getByRole("status");
// An async act lets the clipboard promise settle before the checks.
const press = async (button: HTMLElement) => act(async () => Promise.resolve(fireEvent.click(button)));

beforeEach(() => {
	vi.useFakeTimers();
	writeText.mockResolvedValue(undefined);
	Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
});

afterEach(() => {
	vi.useRealTimers();
	writeText.mockReset();
});

it("copies the value and says so for two seconds after the last press", async () => {
	const ref = createRef<HTMLButtonElement>();
	render(
		<CopyButton ref={ref} {...labels} className="key">
			Copy key
		</CopyButton>,
	);
	const button = screen.getByRole("button", { name: "Copy key" });
	expect(button).toBe(ref.current);
	expect(button).toHaveClass("baui-action", "baui-copy-button", "key");
	expect(button).toHaveAttribute("data-variant", "secondary");
	expect(button).toBeVisible();
	expect(button).toHaveAttribute("data-state", "idle");
	expect(button.querySelectorAll("[aria-hidden='true']")).toHaveLength(2);
	expect(status()).toBeEmptyDOMElement();
	// No timer runs before the first press.
	expect(vi.getTimerCount()).toBe(0);
	await press(button);
	expect(writeText).toHaveBeenCalledWith(key);
	expect(button).toHaveAttribute("data-state", "copied");
	expect(button).toHaveAccessibleName("Copy key");
	expect(status()).toHaveTextContent("Copied");
	act(() => {
		vi.advanceTimersByTime(1500);
	});
	await press(button);
	act(() => {
		vi.advanceTimersByTime(1500);
	});
	expect(button).toHaveAttribute("data-state", "copied");
	act(() => {
		vi.advanceTimersByTime(500);
	});
	expect(button).toHaveAttribute("data-state", "idle");
	expect(status()).toBeEmptyDOMElement();
});

it("says when the browser blocks the clipboard", async () => {
	writeText.mockRejectedValue(new Error("Denied"));
	render(<CopyButton {...labels}>Copy key</CopyButton>);
	await press(screen.getByRole("button"));
	expect(screen.getByRole("button")).toHaveAttribute("data-state", "failed");
	expect(status()).toHaveTextContent("Copy failed");
});

it("says the same when the page has no clipboard, as on plain http", async () => {
	Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
	render(<CopyButton {...labels}>Copy key</CopyButton>);
	await press(screen.getByRole("button"));
	expect(status()).toHaveTextContent("Copy failed");
});

it("leaves the copy to a click handler that prevents it", async () => {
	const onClick = vi.fn((event: { preventDefault: () => void }) => {
		event.preventDefault();
	});
	render(
		<CopyButton {...labels} variant="primary" onClick={onClick}>
			Copy key
		</CopyButton>,
	);
	await press(screen.getByRole("button"));
	expect(onClick).toHaveBeenCalledOnce();
	expect(writeText).not.toHaveBeenCalled();
	expect(screen.getByRole("button")).toHaveAttribute("data-variant", "primary");
});

it("stays hidden in server markup and when the app hides it", () => {
	expect(renderToStaticMarkup(<CopyButton {...labels}>Copy key</CopyButton>)).toMatch(/^<button[^>]* hidden=""/u);
	render(
		<CopyButton {...labels} hidden>
			Copy key
		</CopyButton>,
	);
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
