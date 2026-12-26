import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import TableOfContents from "./TableOfContents";

const items = [
	{ href: "#start", label: "Before you start" },
	{ href: "#r%C3%BCck", label: "Send it back" },
	{ href: "#nowhere", label: "Not written yet" },
	{ href: "#money", label: "The money", level: 2 },
] as const;

const tops: Record<string, number> = {};
const page = { clientHeight: 1000, scrollHeight: 5000, scrollTop: 0 };

beforeEach(() => {
	vi.useFakeTimers();
	Object.assign(tops, { start: 400, rück: 900, money: 1600 });
	Object.assign(page, { clientHeight: 1000, scrollHeight: 5000, scrollTop: 0 });
	for (const name of ["clientHeight", "scrollHeight", "scrollTop"] as const) {
		vi.spyOn(document.documentElement, name, "get").mockImplementation(() => page[name]);
	}
	vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function read(this: HTMLElement) {
		return new DOMRect(0, tops[this.id] ?? 0);
	});
});

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

const view = (list: readonly { href: `#${string}`; label: string; level?: 1 | 2 }[] = items) => (
	<>
		<TableOfContents aria-label="On this page" className="toc" items={list} />
		<h2 id="start">Before you start</h2>
		<h2 id="rück">Send it back</h2>
		<h3 id="money">The money</h3>
	</>
);
const settle = () => {
	act(() => {
		vi.runAllTimers();
	});
};
const current = () =>
	screen
		.getAllByRole("link")
		.filter((link) => link.getAttribute("aria-current") === "location")
		.map(({ textContent }) => textContent);

it("links to the parts and marks the one people read", () => {
	render(view());
	expect(screen.getByRole("navigation", { name: "On this page" })).toHaveClass("baui-contents", "toc");
	expect(screen.getByRole("link", { name: "The money" })).toHaveAttribute("data-level", "2");
	expect(screen.getByRole("link", { name: "The money" })).toHaveAttribute("href", "#money");
	expect(current(), "Before scripts run").toEqual([]);
	settle();
	expect(current(), "The first part at the top of the page").toEqual(["Before you start"]);
	Object.assign(tops, { start: -200, rück: 300, money: 1000 });
	page.scrollTop = 600;
	fireEvent.scroll(window);
	fireEvent.scroll(window);
	settle();
	expect(current()).toEqual(["Send it back"]);
	tops["rück"] = 301;
	fireEvent.scroll(document.body);
	settle();
	expect(current(), "Also hears an element that scrolls").toEqual(["Before you start"]);
});

it("marks the last part at the end of the page, where it cannot reach the top", () => {
	Object.assign(tops, { start: -2000, rück: -900, money: 1000 });
	page.scrollTop = 3999;
	render(view());
	settle();
	expect(current()).toEqual(["The money"]);
	page.scrollTop = 3998;
	fireEvent.scroll(window);
	settle();
	expect(current()).toEqual(["Send it back"]);
});

it("marks nothing at the end of a page that does not scroll, but its first part", () => {
	page.scrollHeight = 1000;
	render(view());
	settle();
	expect(current()).toEqual(["Before you start"]);
});

it("finds a part whose id holds a bare percent sign", () => {
	render(
		<>
			<TableOfContents aria-label="On this page" items={[{ href: "#save-20%", label: "Save 20%" }]} />
			<h2 id="save-20%">Save 20%</h2>
		</>,
	);
	settle();
	expect(current()).toEqual(["Save 20%"]);
});

it("follows other parts and stops listening once it is gone", () => {
	const { rerender, unmount } = render(view());
	settle();
	rerender(view([{ href: "#money", label: "The money" }]));
	settle();
	expect(current()).toEqual(["The money"]);
	rerender(view([{ href: "#nowhere", label: "Not written yet" }]));
	settle();
	expect(current()).toEqual([]);
	const request = vi.spyOn(globalThis, "requestAnimationFrame");
	fireEvent.scroll(window);
	expect(request).toHaveBeenCalledOnce();
	const cancel = vi.spyOn(globalThis, "cancelAnimationFrame");
	unmount();
	expect(cancel).toHaveBeenCalledOnce();
	fireEvent.scroll(window);
	expect(request).toHaveBeenCalledOnce();
});
