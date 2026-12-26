import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentProps, createRef } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import Gallery from "./Gallery";

const pictures = [
	{ alt: "The front", src: "/front.webp", thumbnail: "/front-small.webp" },
	{ alt: "The side", src: "/side.webp" },
	{ alt: "The back", src: "/back.webp" },
];
const labels = {
	previous: "Previous",
	next: "Next",
	position: (current: number, count: number) => `${String(current)} of ${String(count)}`,
};
const props: ComponentProps<typeof Gallery> = { "aria-label": "Oak chair", labels, pictures };
const full = { ...labels, close: "Close", open: "Enlarge" };

const scrollTo = vi.fn();
beforeEach(() => {
	// jsdom has no top layer. Mirror the native open state and its close event.
	Object.assign(HTMLDialogElement.prototype, {
		close(this: HTMLDialogElement) {
			this.removeAttribute("open");
			this.dispatchEvent(new Event("close"));
		},
		showModal(this: HTMLDialogElement) {
			this.setAttribute("open", "");
		},
	});
	scrollTo.mockReset();
	Object.defineProperties(HTMLElement.prototype, {
		clientWidth: { configurable: true, value: 300 },
		offsetLeft: {
			configurable: true,
			get(this: HTMLElement) {
				return 300 * [...(this.parentElement?.children ?? [])].indexOf(this);
			},
		},
		scrollTo: { configurable: true, value: scrollTo },
	});
});

const swipe = (row: HTMLElement, place: number) => {
	row.scrollLeft = place * 300;
	fireEvent.scroll(row);
};
const place = (element: Element | null, left: number, right: number) => {
	vi.spyOn(element ?? document.body, "getBoundingClientRect").mockReturnValue(new DOMRect(left, 0, right - left, 80));
};
const small = (name: string) => screen.getByRole("button", { name });

it("moves with the small pictures and marks the one on the stage", async () => {
	const ref = createRef<HTMLDivElement>();
	render(<Gallery {...props} ref={ref} className="chair" fit="contain" id="g" tone="mint" />);
	expect(ref.current).toHaveClass("baui-gallery", "chair");
	expect(ref.current).toHaveAttribute("id", "g");
	expect(small("The front")).toHaveAttribute("aria-current", "true");
	expect(small("The front")).toHaveAttribute("data-fit", "contain");
	expect(small("The front")).toHaveAttribute("data-tone", "mint");
	expect(small("The front").firstElementChild).toHaveAttribute("src", "/front-small.webp");
	expect(small("The side").firstElementChild).toHaveAttribute("src", "/side.webp");
	await userEvent.click(small("The back"));
	expect(scrollTo).toHaveBeenLastCalledWith({ left: 600 });
	swipe(screen.getByRole("list", { name: "Oak chair" }), 2);
	expect(small("The back")).toHaveAttribute("aria-current", "true");
	expect(small("The front")).not.toHaveAttribute("aria-current");
	expect(screen.getByText("3 of 3")).toBeInTheDocument();
	expect(screen.getByRole("img", { name: "The front" }).parentElement).toHaveAttribute("data-ratio", "landscape");
});

it("keeps the current small picture in view, and only its row scrolls", () => {
	const scrollBy = vi.fn();
	Object.defineProperty(HTMLElement.prototype, "scrollBy", { configurable: true, value: scrollBy });
	render(<Gallery {...props} />);
	const stage = screen.getByRole("list", { name: "Oak chair" });
	const cell = (name: string) => small(name).parentElement;
	place(document.querySelector(".baui-gallery-row"), 100, 300);
	place(cell("The front"), 40, 120);
	place(cell("The side"), 100, 300);
	place(cell("The back"), 290, 370);
	swipe(stage, 1);
	expect(scrollBy, "All of it is in view").not.toHaveBeenCalled();
	swipe(stage, 2);
	expect(scrollBy.mock.calls).toEqual([[{ left: 70 }]]);
	swipe(stage, 0);
	expect(scrollBy).toHaveBeenLastCalledWith({ left: -60 });
	expect(scrollTo).not.toHaveBeenCalled();
	Reflect.deleteProperty(HTMLElement.prototype, "scrollBy");
});

it("names the small pictures as told, or leaves them out", () => {
	const named = { ...labels, thumbnail: (current: number) => `Show picture ${String(current)}` };
	const { rerender } = render(<Gallery {...props} labels={named} />);
	expect(small("Show picture 2")).toBeInTheDocument();
	expect(screen.queryByRole("button", { name: "Enlarge" })).not.toBeInTheDocument();
	expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
	rerender(<Gallery {...props} labels={named} hideThumbnails />);
	expect(screen.queryByRole("button", { name: "Show picture 2" })).not.toBeInTheDocument();
	rerender(<Gallery {...props} labels={named} pictures={pictures.slice(0, 1)} />);
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("opens the full size at the picture people see and comes back to the last one", async () => {
	render(<Gallery {...props} labels={full} />);
	swipe(screen.getByRole("list", { name: "Oak chair" }), 1);
	expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	await userEvent.click(small("Enlarge"));
	const dialog = screen.getByRole("dialog", { name: "Oak chair" });
	expect(scrollTo).toHaveBeenLastCalledWith({ behavior: "instant", left: 300 });
	expect(within(dialog).getByText("2 of 3")).toBeInTheDocument();
	expect(within(dialog).getByRole("img", { name: "The side" }).parentElement).toHaveAttribute("data-fit", "contain");
	const calls = scrollTo.mock.calls.length;
	swipe(within(dialog).getByRole("list"), 2);
	expect(scrollTo, "People swipe on by themselves").toHaveBeenCalledTimes(calls);
	await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
	expect(scrollTo).toHaveBeenLastCalledWith({ behavior: "instant", left: 600 });
	expect(scrollTo).toHaveBeenCalledTimes(calls + 1);
	expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	expect(small("The back")).toHaveAttribute("aria-current", "true");
});

it("offers the full size only with a name for the way in and the way out", () => {
	const { rerender } = render(<Gallery {...props} labels={{ ...labels, open: "Enlarge" }} />);
	expect(screen.queryByRole("button", { name: "Enlarge" })).not.toBeInTheDocument();
	rerender(<Gallery {...props} labels={{ ...labels, close: "Close" }} />);
	expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
});

it("comes back after the Escape key as well", async () => {
	render(<Gallery {...props} labels={full} />);
	await userEvent.click(small("Enlarge"));
	const dialog = screen.getByRole<HTMLDialogElement>("dialog");
	swipe(within(dialog).getByRole("list"), 1);
	act(() => {
		dialog.close();
	});
	expect(scrollTo).toHaveBeenLastCalledWith({ behavior: "instant", left: 300 });
	expect(within(dialog).queryByRole("list", { hidden: true })).not.toBeInTheDocument();
});
