import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import Toolbar from "./Toolbar";

const bulk = (props: object = {}, extra: object = {}) => (
	<>
		<Toolbar aria-label="Selected orders" {...props}>
			<button type="button">Ship</button>
			<button type="button" disabled>
				Refund
			</button>
			<button type="button" hidden>
				Hidden
			</button>
			<input name="token" type="hidden" />
			<a href="#labels">Print labels</a>
			<button type="button" {...extra}>
				Archive
			</button>
		</Toolbar>
		<button type="button">After</button>
	</>
);
const control = (name: string) => screen.getByRole(name === "Print labels" ? "link" : "button", { name });
const stops = (names = ["Ship", "Print labels", "Archive"]) =>
	names.map((name) => control(name).getAttribute("tabindex"));

it("names a toolbar and leaves every control its own tab stop in server markup", () => {
	const ref = createRef<HTMLDivElement>();
	const { unmount } = render(bulk({ ref, className: "bulk" }));
	const toolbar = screen.getByRole("toolbar", { name: "Selected orders" });
	expect(toolbar).toBe(ref.current);
	expect(toolbar).toHaveClass("baui-toolbar", "bulk");
	expect(toolbar).toHaveAttribute("tabindex", "-1");
	expect(toolbar).toHaveAttribute("aria-orientation", "horizontal");
	expect(stops()).toEqual(["0", "-1", "-1"]);
	unmount();
	expect(ref.current).toBeNull();
	expect(renderToStaticMarkup(bulk())).not.toMatch(/<(button|a)[^>]* tabindex/u);
});

it("moves one tab stop with the arrow keys, wrapping at both ends", async () => {
	const user = userEvent.setup();
	render(bulk());
	await user.tab();
	expect(control("Ship")).toHaveFocus();
	await user.keyboard("{ArrowRight}");
	expect(control("Print labels")).toHaveFocus();
	expect(stops()).toEqual(["-1", "0", "-1"]);
	await user.keyboard("{ArrowRight}{ArrowRight}");
	expect(control("Ship")).toHaveFocus();
	await user.keyboard("{ArrowLeft}");
	expect(control("Archive")).toHaveFocus();
	await user.keyboard("{Home}");
	expect(control("Ship")).toHaveFocus();
	await user.keyboard("{End}");
	await user.tab();
	expect(control("After")).toHaveFocus();
	await user.tab({ shift: true });
	expect(control("Archive")).toHaveFocus();
});

it("reverses the arrow keys in right-to-left text and leaves shortcuts alone", () => {
	render(
		<div dir="rtl">
			<Toolbar aria-label="الطلبات المحددة">
				<button type="button">شحن</button>
				<button type="button">أرشفة</button>
			</Toolbar>
		</div>,
	);
	const ship = screen.getByRole("button", { name: "شحن" });
	const archive = screen.getByRole("button", { name: "أرشفة" });
	ship.focus();
	expect(fireEvent.keyDown(ship, { key: "ArrowLeft" })).toBe(false);
	expect(archive).toHaveFocus();
	fireEvent.keyDown(archive, { key: "ArrowRight" });
	expect(ship).toHaveFocus();
	ship.focus();
	fireEvent.keyDown(ship, { key: "ArrowLeft" });
	expect(fireEvent.keyDown(archive, { key: "ArrowLeft", altKey: true })).toBe(true);
	expect(fireEvent.keyDown(archive, { key: "a" })).toBe(true);
	expect(archive).toHaveFocus();
});

it("uses the up and down arrows when vertical", () => {
	render(bulk({ orientation: "vertical" }));
	expect(screen.getByRole("toolbar")).toHaveAttribute("aria-orientation", "vertical");
	control("Ship").focus();
	expect(fireEvent.keyDown(control("Ship"), { key: "ArrowRight" })).toBe(true);
	fireEvent.keyDown(control("Ship"), { key: "ArrowDown" });
	expect(control("Print labels")).toHaveFocus();
	fireEvent.keyDown(control("Print labels"), { key: "ArrowUp" });
	expect(control("Ship")).toHaveFocus();
});

it("keeps one tab stop as controls turn disabled, leave or arrive", async () => {
	const { rerender } = render(bulk());
	control("Archive").focus();
	expect(stops()).toEqual(["-1", "-1", "0"]);
	// The stop moves to the first control, so Tab can still reach the toolbar.
	rerender(bulk({}, { disabled: true }));
	await waitFor(() => {
		expect(stops(["Ship", "Print labels"])).toEqual(["0", "-1"]);
	});
	rerender(bulk());
	await waitFor(() => {
		expect(stops()).toEqual(["0", "-1", "-1"]);
	});
	control("Ship").remove();
	await waitFor(() => {
		expect(stops(["Print labels", "Archive"])).toEqual(["0", "-1"]);
	});
});

const packing = (
	<dialog aria-label="Bulk actions" open>
		<Toolbar aria-label="Selected orders">
			<button type="button">Ship</button>
			<button type="button">Pack</button>
			<button type="button">Label</button>
		</Toolbar>
	</dialog>
);
const flush = async () =>
	new Promise((resolve) => {
		setTimeout(resolve);
	});

it("keeps the current stop while other controls change, also inside a dialog", async () => {
	render(packing);
	const [ship, pack, label] = ["Ship", "Pack", "Label"].map((name) => screen.getByRole("button", { name }));
	pack?.focus();
	label?.setAttribute("disabled", "");
	await flush();
	expect([ship, pack].map((button) => button?.getAttribute("tabindex"))).toEqual(["-1", "0"]);
	pack?.setAttribute("hidden", "");
	await waitFor(() => {
		expect(ship).toHaveAttribute("tabindex", "0");
	});
});

it("moves the stop off a control that turns inert", async () => {
	render(packing);
	screen.getByRole("button", { name: "Ship" }).setAttribute("inert", "");
	await waitFor(() => {
		expect(screen.getByRole("button", { name: "Pack" })).toHaveAttribute("tabindex", "0");
	});
});

it("leaves the arrow keys to text fields and popups and ignores focus on the toolbar itself", () => {
	render(
		<Toolbar aria-label="Find">
			<input aria-label="Search" />
			<button type="button">Go</button>
			<div popover="manual">
				<button type="button">Saved search</button>
			</div>
		</Toolbar>,
	);
	const search = screen.getByRole("textbox", { name: "Search" });
	search.focus();
	expect(fireEvent.keyDown(search, { key: "ArrowRight" })).toBe(true);
	expect(search).toHaveFocus();
	const saved = screen.getByRole("button", { name: "Saved search", hidden: true });
	expect(saved).not.toHaveAttribute("tabindex");
	expect(fireEvent.keyDown(saved, { key: "ArrowRight" })).toBe(true);
	screen.getByRole("toolbar").focus();
	expect(search).toHaveAttribute("tabindex", "0");
});

it("leaves out elements focusable only from scripts but keeps the app's own focusable ones", async () => {
	const user = userEvent.setup();
	render(
		<Toolbar aria-label="Text formatting">
			<button type="button">Bold</button>
			<output tabIndex={-1}>Saved</output>
			<div aria-label="Color" role="radiogroup" tabIndex={0} />
		</Toolbar>,
	);
	// The app's own tab stop stays the stop, and arrows skip the status region.
	const color = screen.getByRole("radiogroup", { name: "Color" });
	await user.tab();
	expect(color).toHaveFocus();
	await user.keyboard("{ArrowRight}");
	expect(control("Bold")).toHaveFocus();
	expect(color).toHaveAttribute("tabindex", "-1");
	await user.keyboard("{ArrowRight}");
	expect(color).toHaveFocus();
	expect(screen.getByRole("status")).toHaveAttribute("tabindex", "-1");
});

it("lets the app handle focus and keys first", () => {
	const onFocus = vi.fn();
	const onKeyDown = vi.fn((event: { key: string; preventDefault: () => void }) => {
		if (event.key === "End") {
			event.preventDefault();
		}
	});
	render(bulk({ onFocus, onKeyDown }));
	control("Ship").focus();
	expect(onFocus).toHaveBeenCalledOnce();
	fireEvent.keyDown(control("Ship"), { key: "End" });
	expect(onKeyDown).toHaveBeenCalledOnce();
	expect(control("Ship")).toHaveFocus();
});

it("passes the toolbar to callback refs and takes it back on unmount", () => {
	const cleanup = vi.fn();
	const withCleanup = vi.fn(() => cleanup);
	const plain = vi.fn();
	const first = render(<Toolbar ref={withCleanup} aria-label="One" />);
	const second = render(<Toolbar ref={plain} aria-label="Two" />);
	expect(withCleanup).toHaveBeenCalledWith(screen.getByRole("toolbar", { name: "One" }));
	expect(plain).toHaveBeenCalledWith(screen.getByRole("toolbar", { name: "Two" }));
	first.unmount();
	second.unmount();
	expect(cleanup).toHaveBeenCalledOnce();
	expect(plain).toHaveBeenLastCalledWith(null);
});
