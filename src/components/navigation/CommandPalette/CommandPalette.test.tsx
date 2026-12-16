import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentProps, createRef } from "react";
import { beforeAll, expect, it, vi } from "vitest";

import CommandPalette from "./CommandPalette";
import { listen } from "./shortcut";

// jsdom has no modal dialogs or scrolling. These stand in for the browser.
beforeAll(() => {
	HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
		this.setAttribute("open", "");
	};
	HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
		this.removeAttribute("open");
		this.dispatchEvent(new Event("close"));
	};
	Element.prototype.scrollTo = () => undefined;
});

const groups = [
	{
		label: "Orders",
		items: [
			{
				id: "1042",
				label: "Order #1042",
				href: "#order-1042",
				icon: <svg data-testid="icon" />,
				hint: "Shipped",
			},
			{ id: "1041", label: "Order #1041", href: "#order-1041" },
		],
	},
	{ label: "Help pages", items: [{ id: "products", label: "Products", href: "#products", keywords: ["Stock"] }] },
	{ label: "Actions", items: [{ id: "new", label: "Create order" }] },
];

const element = (props: Partial<ComponentProps<typeof CommandPalette>> = {}) => (
	<CommandPalette
		aria-label="Search"
		closeLabel="Close"
		empty="No results"
		groups={groups}
		id="search"
		open
		{...props}
	/>
);
const view = (props: Partial<ComponentProps<typeof CommandPalette>> = {}) => render(element(props));

const field = () => screen.getByRole("textbox", { name: "Search" });
const result = (name: string) =>
	screen.getByRole(name === "Create order" ? "button" : "link", { name: new RegExp(name, "u") });
const press = (key: string, init: object = {}) =>
	fireEvent.keyDown(document.activeElement ?? document.body, { key, ...init });
const names = () => Array.from(document.querySelectorAll(".baui-command-label"), (label) => label.textContent);

it("names a dialog, a search field, a close button and grouped results", () => {
	const ref = createRef<HTMLDialogElement>();
	view({ ref, className: "wide", placeholder: "Search orders" });
	const dialog = screen.getByRole("dialog", { name: "Search" });
	expect(dialog).toBe(ref.current);
	expect(dialog).toHaveClass("baui-dialog", "baui-command-palette", "wide");
	expect(dialog).toHaveAttribute("closedby", "any");
	const close = screen.getByRole("button", { name: "Close" });
	expect(close).toHaveAttribute("command", "close");
	expect(close).toHaveAttribute("commandfor", "search");
	expect(close.querySelector("path")).toHaveAttribute("d", "m6 6 12 12M18 6 6 18");
	expect(field()).toHaveAttribute("placeholder", "Search orders");
	expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
		"Orders",
		"Help pages",
		"Actions",
	]);
	expect(screen.getByRole("list", { name: "Help pages" })).toContainElement(result("Products"));
	expect(result("Order #1042")).toHaveAttribute("href", "#order-1042");
	expect(result("Order #1042")).toHaveTextContent("Order #1042Shipped");
	expect(result("Order #1042")).toContainElement(screen.getByTestId("icon"));
	expect(result("Order #1041").querySelector(".baui-command-hint")).toBeNull();
	expect(result("Create order")).toHaveAttribute("type", "button");
	expect(screen.getByRole("status")).toBeEmptyDOMElement();
});

it("moves focus with the arrow keys through the field and the results, wrapping at both ends", () => {
	const onKeyDown = vi.fn();
	view({ onKeyDown });
	field().focus();
	expect(press("ArrowDown")).toBe(false);
	expect(result("Order #1042")).toHaveFocus();
	press("ArrowDown");
	expect(result("Order #1041")).toHaveFocus();
	press("End");
	expect(result("Create order")).toHaveFocus();
	press("ArrowDown");
	expect(field()).toHaveFocus();
	expect(press("ArrowUp")).toBe(false);
	expect(result("Create order")).toHaveFocus();
	press("Home");
	expect(field()).toHaveFocus();
	// The caret keys, shortcuts and an input method's candidate list keep their keys.
	expect(press("Home")).toBe(true);
	expect(press("ArrowDown", { altKey: true })).toBe(true);
	expect(press("ArrowDown", { isComposing: true })).toBe(true);
	expect(field()).toHaveFocus();
	expect(onKeyDown).toHaveBeenCalledTimes(9);
});

it("lets the app's key handler take a key", () => {
	view({
		onKeyDown: (event) => {
			event.preventDefault();
		},
	});
	field().focus();
	expect(press("ArrowDown")).toBe(false);
	expect(field()).toHaveFocus();
});

it("sends letters typed on a result back to the search field", () => {
	view();
	result("Products").focus();
	for (const init of [
		{ key: " " },
		{ key: "Tab" },
		{ key: "c", ctrlKey: true },
		{ key: "c", metaKey: true },
		{ key: "c", altKey: true },
	]) {
		expect(fireEvent.keyDown(result("Products"), init)).toBe(true);
		expect(result("Products")).toHaveFocus();
	}
	expect(fireEvent.keyDown(result("Products"), { key: "s" })).toBe(true);
	expect(field()).toHaveFocus();
	screen.getByRole("button", { name: "Close" }).focus();
	press("x");
	expect(field()).toHaveFocus();
});

it("finds every word in labels and keywords, ignoring case and accents", async () => {
	const user = userEvent.setup();
	const onQueryChange = vi.fn();
	view({ onQueryChange });
	await user.type(field(), " ORDER ");
	expect(onQueryChange).toHaveBeenLastCalledWith(" ORDER ");
	expect(names()).toEqual(["Order #1042", "Order #1041", "Create order"]);
	expect(screen.queryByRole("heading", { name: "Help pages" })).not.toBeInTheDocument();
	await user.type(field(), "créate");
	expect(names()).toEqual(["Create order"]);
	await user.clear(field());
	await user.type(field(), "1041 order");
	expect(names()).toEqual(["Order #1041"]);
	await user.clear(field());
	await user.type(field(), "stock");
	expect(names()).toEqual(["Products"]);
});

it("says when nothing matches and keeps focus in the field", async () => {
	const user = userEvent.setup();
	const scrollTo = vi.spyOn(Element.prototype, "scrollTo");
	view();
	await user.type(field(), "was");
	expect(scrollTo).toHaveBeenLastCalledWith({ top: 0 });
	expect(names()).toEqual([]);
	expect(screen.getByRole("status")).toHaveTextContent("No results");
	expect(press("Enter")).toBe(true);
	press("ArrowDown");
	expect(field()).toHaveFocus();
});

it("shows results unfiltered when the app filters them", () => {
	const { rerender } = view();
	rerender(element({ filter: false, groups: [{ label: "Posts", items: [{ id: "p", label: "Spring sale" }] }] }));
	fireEvent.change(field(), { target: { value: "discount" } });
	expect(names()).toEqual(["Spring sale"]);
});

it("opens the first result with Enter in the field, closes and resets", async () => {
	const user = userEvent.setup();
	const onSelect = vi.fn();
	const onClose = vi.fn();
	const onQueryChange = vi.fn();
	view({ onClose, onQueryChange, onSelect });
	await user.type(field(), "create");
	expect(press("Enter", { isComposing: true })).toBe(true);
	expect(onSelect).not.toHaveBeenCalled();
	expect(press("Enter")).toBe(false);
	expect(onSelect).toHaveBeenCalledWith("new", expect.objectContaining({ type: "click" }));
	expect(screen.getByRole("dialog", { hidden: true })).not.toHaveAttribute("open");
	expect(onClose).toHaveBeenCalledOnce();
	expect(onQueryChange).toHaveBeenLastCalledWith("");
	expect(screen.getByRole("textbox", { hidden: true })).toHaveValue("");
	expect(document.querySelectorAll(".baui-command")).toHaveLength(4);
});

it("lets a router take over a link it picks with the pointer", async () => {
	const user = userEvent.setup();
	const onSelect = vi.fn((_id: string, event: { preventDefault: () => void }) => {
		event.preventDefault();
	});
	view({ onSelect });
	await user.click(result("Products"));
	expect(onSelect).toHaveBeenCalledWith("products", expect.objectContaining({ defaultPrevented: true }));
	expect(window.location.hash).toBe("");
});

it("opens with Ctrl or ⌘ and the shortcut key, and selects the search text when open", async () => {
	const user = userEvent.setup();
	const { rerender, unmount } = view({ open: false, shortcut: "K" });
	const dialog = screen.getByRole("dialog", { hidden: true });
	const showModal = vi.spyOn(HTMLDialogElement.prototype, "showModal");
	await user.keyboard("{Shift>}{Control>}k{/Control}{/Shift}{Alt>}{Meta>}k{/Meta}{/Alt}{Control>}j{/Control}k");
	// On a Dvorak keyboard the K position types t.
	fireEvent.keyDown(document.body, { key: "t", code: "KeyK", ctrlKey: true });
	expect(showModal).not.toHaveBeenCalled();
	await user.keyboard("{Control>}k{/Control}");
	expect(showModal).toHaveBeenCalledOnce();
	expect(dialog).toHaveAttribute("open");
	const select = vi.spyOn(HTMLInputElement.prototype, "select");
	expect(fireEvent.keyDown(document.body, { key: "k", metaKey: true })).toBe(false);
	expect(fireEvent.keyDown(document.body, { key: "ن", code: "KeyK", ctrlKey: true })).toBe(false);
	expect(fireEvent.keyDown(document.body, { key: "Unidentified", code: "KeyK", ctrlKey: true })).toBe(false);
	expect(showModal).toHaveBeenCalledOnce();
	expect(select).toHaveBeenCalledTimes(3);
	rerender(element({ open: false, shortcut: "p" }));
	expect(fireEvent.keyDown(document.body, { key: "k", ctrlKey: true })).toBe(true);
	expect(fireEvent.keyDown(document.body, { key: "p", ctrlKey: true })).toBe(false);
	unmount();
	expect(fireEvent.keyDown(document.body, { key: "k", ctrlKey: true })).toBe(true);
});

it("leaves shortcuts alone when none is set, when handled already or without its palette", () => {
	view({ open: false });
	expect(fireEvent.keyDown(document.body, { key: "k", ctrlKey: true })).toBe(true);
	const stop = listen("missing", "k");
	expect(fireEvent.keyDown(document.body, { key: "k", ctrlKey: true })).toBe(true);
	stop();
	const own = listen("search", "k");
	const taken = (event: KeyboardEvent) => {
		event.preventDefault();
	};
	document.body.addEventListener("keydown", taken, { once: true });
	const showModal = vi.spyOn(HTMLDialogElement.prototype, "showModal");
	act(() => {
		fireEvent.keyDown(document.body, { key: "k", ctrlKey: true });
	});
	expect(showModal).not.toHaveBeenCalled();
	own();
});
