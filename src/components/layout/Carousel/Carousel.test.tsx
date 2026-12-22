import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

import Carousel from "./Carousel";

const slides = (count: number) =>
	Array.from({ length: count }, (_, index) => <li key={index}>{`Slide ${String(index + 1)}`}</li>);

const labels = { nextLabel: "Next", previousLabel: "Previous" };
const range = (first: number, last: number, count: number) => `${String(first)}-${String(last)}/${String(count)}`;
const element = (props: object = {}, count = 4) => (
	<Carousel aria-label="Needs your attention" {...props}>
		{slides(count)}
	</Carousel>
);
const view = (props: object = {}, count = 4) => render(element(props, count));
const track = () => screen.getByRole("list");
const scroll = (left: number) => {
	Object.defineProperty(track(), "scrollLeft", { configurable: true, value: left });
	fireEvent.scroll(track());
};
const size = (scrollWidth: number, clientWidth = 400) => {
	vi.spyOn(HTMLUListElement.prototype, "scrollWidth", "get").mockReturnValue(scrollWidth);
	vi.spyOn(HTMLUListElement.prototype, "clientWidth", "get").mockReturnValue(clientWidth);
};
// React listens for the prefixed name here, as jsdom has no AnimationEvent.
const appear = () => fireEvent(track(), new Event("webkitAnimationStart", { bubbles: true }));
const scrolled = vi.fn();
const style = document.createElement("style");

beforeAll(() => {
	HTMLUListElement.prototype.scrollBy = scrolled;
});

// Slides are 300px wide with a 12px gap, side by side in a 400px row that starts 10px from the left.
beforeEach(() => {
	size(1236);
	vi.spyOn(HTMLUListElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 0, 400, 80));
	vi.spyOn(HTMLLIElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLLIElement) {
		return new DOMRect(Array.prototype.indexOf.call(this.parentElement?.children, this) * 312, 0, 300, 80);
	});
	style.textContent = ".baui-carousel-track { column-gap: 12px; }";
	document.head.append(style);
});

afterEach(() => {
	vi.restoreAllMocks();
	scrolled.mockReset();
	style.remove();
});

it("names a region and its focusable list of slides", () => {
	const ref = createRef<HTMLElement>();
	view({ ref, className: "home" });
	expect(screen.getByRole("region", { name: "Needs your attention" })).toBe(ref.current);
	expect(ref.current).toHaveClass("baui-carousel", "home");
	expect(screen.getByRole("list", { name: "Needs your attention" })).toHaveClass("baui-carousel-track");
	expect(track()).toHaveAttribute("tabindex", "0");
	expect(screen.getAllByRole("listitem")).toHaveLength(4);
	expect(ref.current?.children).toHaveLength(1);
});

it("leaves the row out of the tab order when the slides hold the focus stops", () => {
	view({ tabIndex: -1 });
	expect(track()).toHaveAttribute("tabindex", "-1");
});

it("scrolls only the row, one slide at a time, and shows the position", () => {
	view({ ...labels, position: range });
	const previous = screen.getByRole("button", { name: "Previous" });
	const next = screen.getByRole("button", { name: "Next" });
	expect(screen.getByText("1-1/4")).toBeInTheDocument();
	expect(previous).toHaveAttribute("aria-disabled", "true");
	expect(next).toHaveAttribute("aria-disabled", "false");
	expect(next.querySelector(".baui-chevron")).toHaveAttribute("data-toward", "end");
	expect(previous.querySelector(".baui-chevron")).toHaveAttribute("data-toward", "start");
	fireEvent.click(previous);
	expect(scrolled).not.toHaveBeenCalled();
	fireEvent.click(next);
	expect(scrolled).toHaveBeenLastCalledWith({ left: 312 - 10 });
	scroll(1);
	expect(screen.getByText("1-1/4")).toBeInTheDocument();
	expect(previous).toHaveAttribute("aria-disabled", "false");
	scroll(312);
	expect(screen.getByText("2-2/4")).toBeInTheDocument();
	expect(previous).toHaveAttribute("aria-disabled", "false");
	fireEvent.click(previous);
	expect(scrolled).toHaveBeenLastCalledWith({ left: -10 });
	fireEvent.click(next);
	expect(scrolled).toHaveBeenLastCalledWith({ left: 624 - 10 });
	scroll(700);
	expect(screen.getByText("3-3/4")).toBeInTheDocument();
	expect(next).toHaveAttribute("aria-disabled", "false");
	scroll(835);
	expect(screen.getByText("4-4/4")).toBeInTheDocument();
	expect(next).toHaveAttribute("aria-disabled", "true");
	scrolled.mockReset();
	fireEvent.click(next);
	expect(scrolled).not.toHaveBeenCalled();
});

it("shows the range of whole slides when several fit", () => {
	// Exactly two slides and their gap fill the row.
	size(1236, 612);
	view({ position: range });
	expect(screen.getByText("1-2/4")).toBeInTheDocument();
	scroll(440);
	expect(screen.getByText("2-3/4")).toBeInTheDocument();
	// At the end the last two show whole, whatever the offset rounds to.
	scroll(623.5);
	expect(screen.getByText("3-4/4")).toBeInTheDocument();
});

it("counts and moves from the right in right-to-left rows", () => {
	style.textContent = ".baui-carousel-track { column-gap: 12px; direction: rtl; }";
	view({ ...labels, position: range });
	scroll(-312);
	expect(screen.getByText("2-2/4")).toBeInTheDocument();
	fireEvent.click(screen.getByRole("button", { name: "Next" }));
	expect(scrolled).toHaveBeenLastCalledWith({ left: 924 - 410 });
	fireEvent.click(screen.getByRole("button", { name: "Previous" }));
	expect(scrolled).toHaveBeenLastCalledWith({ left: 300 - 410 });
	scroll(-0.5);
	expect(screen.getByText("1-1/4")).toBeInTheDocument();
});

it("shows only the controls it has labels for", () => {
	const { rerender } = view({ position: range });
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
	rerender(element({ previousLabel: "Previous" }));
	expect(document.querySelector(".baui-carousel-controls")).not.toBeInTheDocument();
	rerender(element({ nextLabel: "Next" }));
	expect(document.querySelector(".baui-carousel-controls")).not.toBeInTheDocument();
	expect(screen.queryByText("1-1/4")).not.toBeInTheDocument();
	rerender(element(labels));
	expect(screen.getAllByRole("button")).toHaveLength(2);
	expect(document.querySelector(".baui-carousel-controls")?.children).toHaveLength(2);
});

it("hides the controls while every slide fits and measures again when slides arrive", async () => {
	size(400);
	const { rerender } = view({ ...labels, position: range }, 0);
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
	size(1236);
	rerender(element({ ...labels, position: range }));
	expect(await screen.findByText("1-1/4")).toBeInTheDocument();
});

it("measures again when a pointer reaches the row, as a resize can change what fits", () => {
	size(400);
	view({ ...labels, position: range });
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
	size(1236);
	fireEvent.pointerEnter(track());
	expect(screen.getByText("1-1/4")).toBeInTheDocument();
	size(400);
	fireEvent.pointerEnter(track());
	expect(screen.queryByText("1-1/4")).not.toBeInTheDocument();
});

it("keeps room for the controls of a hidden row and measures it when it appears", () => {
	size(0, 0);
	view({ ...labels, position: range });
	const controls = document.querySelector(".baui-carousel-controls");
	expect(controls).toHaveAttribute("data-known", "false");
	expect(controls).toHaveStyle({ "--baui-carousel-count": "4" });
	expect(screen.getByRole("button", { name: "Previous" })).toHaveAttribute("aria-disabled", "true");
	expect(screen.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "false");
	size(1236, 612);
	appear();
	expect(controls).toHaveAttribute("data-known", "true");
	expect(screen.getByText("1-2/4")).toBeInTheDocument();
	size(612, 612);
	appear();
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("treats a row without a gap as slides side by side", () => {
	style.remove();
	view({ position: range });
	scroll(300);
	expect(screen.getByText("2-2/4")).toBeInTheDocument();
});

it("stops watching for slides once removed", async () => {
	const { unmount } = view({ position: range });
	const list = track();
	const counted = vi.fn(() => 9);
	Object.defineProperty(list, "childElementCount", { configurable: true, get: counted });
	const add = () =>
		act(async () => {
			list.append(document.createElement("li"));
			await new Promise((resolve) => setTimeout(resolve));
		});
	await add();
	// The position shows the getter's count, so a later read would mean the row was measured.
	expect(screen.getByText("1-1/9")).toBeInTheDocument();
	unmount();
	await add();
	expect(counted).toHaveBeenCalledOnce();
});
