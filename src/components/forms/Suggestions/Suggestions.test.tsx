import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { matching } from "./match";
import Suggestions from "./Suggestions";

// jsdom hides every datalist and cannot scroll. The stylesheet shows the open list under the field.
const style = document.createElement("style");
style.textContent = ".baui-suggest-popup datalist { display: block }";
const scrolled = vi.fn();
// Report whether the component took over a key: window listeners run after React's.
const prevented = vi.fn<(defaulted: boolean) => void>();
const listen = (event: KeyboardEvent) => {
	prevented(event.defaultPrevented);
};

beforeEach(() => {
	document.head.append(style);
	window.addEventListener("keydown", listen);
	Element.prototype.scrollIntoView = scrolled;
});

afterEach(() => {
	style.remove();
	window.removeEventListener("keydown", listen);
	vi.clearAllMocks();
});

const cities = [{ value: "Freiburg" }, { value: "Frankfurt", label: "Frankfurt am Main" }, { value: "Hamburg" }];
const selected = () => screen.getAllByRole<HTMLOptionElement>("option").map((option) => option.selected);
const status = () => screen.getByRole("status").textContent;
const stop = vi.fn((event: { preventDefault: () => void }) => {
	event.preventDefault();
});

it("keeps the native datalist until scripts load, then hydrates into a combobox", () => {
	const [list, handleMouseDown] = [createRef<HTMLDataListElement>(), vi.fn()];
	const listProps = { ref: list, id: "to", onMouseDown: handleMouseDown };
	const routes = [{ value: "BER", label: "Berlin" }, { value: "Ulm" }];
	const tree = <Suggestions aria-label="To" listProps={listProps} options={routes} type="search" />;
	const container = document.body.appendChild(document.createElement("div"));
	container.innerHTML = renderToString(tree);
	const to = within(container).getByRole<HTMLInputElement>("combobox", { name: "To" });
	const datalist = container.querySelector("datalist");
	expect([to.getAttribute("list"), to.type, to.list]).toEqual(["to", "search", datalist]);
	expect(to).not.toHaveAttribute("role");
	const options = Array.from(container.querySelectorAll("option"), (option) => `${option.label}=${option.value}`);
	expect(options).toEqual(["Berlin=BER", "Ulm=Ulm"]);
	const failed = vi.spyOn(console, "error");
	render(tree, { container, hydrate: true });
	expect(failed).not.toHaveBeenCalled();
	expect([to.getAttribute("role"), to.getAttribute("aria-controls")]).toEqual(["combobox", "to"]);
	expect([to.getAttribute("list"), to.type]).toEqual([null, "search"]);
	// The caller's ref and mousedown handler reach the list.
	fireEvent.mouseDown(datalist ?? to);
	expect([list.current, handleMouseDown.mock.calls.length]).toEqual([datalist, 1]);
});

it("keeps refs, classes and free text and matches in the form's language once scripts take over", async () => {
	const user = userEvent.setup();
	const [ref, other] = [createRef<HTMLInputElement>(), createRef<HTMLInputElement>()];
	const view = (target: typeof ref) => (
		<form aria-label="Trip" lang="tr">
			<Suggestions ref={target} aria-label="From" className="origin" name="from" options={cities} />
		</form>
	);
	const { rerender } = render(view(ref));
	const from = screen.getByRole("combobox", { name: "From" });
	expect(from).toBe(ref.current);
	expect(from).toHaveClass("baui-input", "baui-suggestions", "origin");
	expect([from.getAttribute("type"), from.getAttribute("autocomplete")]).toEqual(["text", "off"]);
	expect([from.getAttribute("aria-autocomplete"), from.getAttribute("aria-expanded")]).toEqual(["list", "false"]);
	await user.type(from, "EIBURG");
	expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("from")).toBe("EIBURG");
	expect(from).toHaveAttribute("aria-expanded", "false");
	rerender(view(other));
	expect([ref.current, other.current]).toEqual([null, from]);
});

it("filters as you type, announces the count and moves through options with wrapping arrows", async () => {
	const user = userEvent.setup();
	const [handleChange, handleSelect] = [vi.fn(), vi.fn()];
	const resultsLabel = (count: number) => `${String(count)} Städte`;
	const handlers = { onChange: handleChange, onOptionSelect: handleSelect };
	render(<Suggestions aria-label="City" lang="de" options={cities} resultsLabel={resultsLabel} {...handlers} />);
	const city = screen.getByRole("combobox", { name: "City" });
	await user.type(city, "FR");
	expect(city).toHaveAttribute("aria-expanded", "true");
	expect(city).not.toHaveAttribute("aria-activedescendant");
	const list = screen.getByRole("group", { name: "City" });
	expect(within(list).getAllByRole("option")).toHaveLength(2);
	expect(status()).toBe("2 Städte");
	expect(list.parentElement?.querySelector("p")).toBeNull();
	const active = () => document.getElementById(city.getAttribute("aria-activedescendant") ?? "")?.textContent;
	const moves = [];
	for (const key of ["Down", "Down", "Down", "Up", "Up", "Up"]) {
		await user.keyboard(`{Arrow${key}}`);
		moves.push(active());
	}
	expect(moves).toEqual(Array.from({ length: 3 }, () => ["Freiburg", "Frankfurt am Main"]).flat());
	expect(selected()).toEqual([false, true]);
	expect(scrolled).toHaveBeenLastCalledWith({ block: "nearest" });
	handleChange.mockClear();
	await user.keyboard("{Enter}");
	expect(city).toHaveValue("Frankfurt");
	expect(handleChange).toHaveBeenCalledOnce();
	expect(handleSelect).toHaveBeenCalledExactlyOnceWith("Frankfurt");
	expect(city).toHaveAttribute("aria-expanded", "false");
	expect(city).not.toHaveAttribute("aria-activedescendant");
	expect(prevented).toHaveBeenLastCalledWith(true);
});

it("matches in the field's language, ignoring case, accents and spaces around the text", () => {
	const places = [{ value: "Zürich" }, { value: "ISPARTA" }, { value: "FRA", label: "Frankfurt am Main" }];
	const find = (query: string, lang?: string) => matching(places, query, lang).map(({ value }) => value);
	expect(find(" zurich ", "de")).toEqual(["Zürich"]);
	expect(find("ısparta", "tr")).toEqual(["ISPARTA"]);
	expect(find("ısparta", "en")).toEqual([]);
	expect(find("am main", "")).toEqual(["FRA"]);
	expect(find("mainfra", "en_US")).toEqual([]);
	expect(find("")).toHaveLength(3);
});

it("opens with Alt+Down, closes with Escape, Alt+Up or blur and leaves other keys alone", async () => {
	const user = userEvent.setup();
	const [handleSubmit, handleBlur] = [vi.fn(stop), vi.fn()];
	render(
		<form aria-label="Search" onSubmit={handleSubmit}>
			<Suggestions aria-label="Store" options={cities} onBlur={handleBlur} />
			<button type="submit">Go</button>
		</form>,
	);
	const store = screen.getByRole("combobox", { name: "Store" });
	await user.tab();
	await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
	expect(store).toHaveAttribute("aria-expanded", "true");
	expect(selected()).toEqual([false, false, false]);
	await user.keyboard("{Alt>}{ArrowUp}{/Alt}");
	expect(store).toHaveAttribute("aria-expanded", "false");
	await user.keyboard("{Alt>}{ArrowUp}{/Alt}");
	expect(prevented).toHaveBeenLastCalledWith(false);
	await user.keyboard("{ArrowUp}");
	// A press while the list is open keeps the active option.
	await user.click(store);
	expect(selected()).toEqual([false, false, true]);
	await user.keyboard("{Escape}");
	expect(store).toHaveAttribute("aria-expanded", "false");
	expect(prevented).toHaveBeenLastCalledWith(true);
	await user.keyboard("{Escape}");
	expect(prevented).toHaveBeenLastCalledWith(false);
	await user.keyboard("{Control>}{ArrowDown}{/Control}{Meta>}{ArrowDown}{/Meta}{Shift>}{ArrowDown}{/Shift}");
	fireEvent.keyDown(store, { key: "ArrowDown", isComposing: true });
	expect(store).toHaveAttribute("aria-expanded", "false");
	await user.keyboard("{ArrowDown}");
	expect(handleBlur).not.toHaveBeenCalled();
	await user.tab();
	expect(store).toHaveAttribute("aria-expanded", "false");
	expect(handleBlur).toHaveBeenCalledOnce();
	await user.click(store);
	await user.keyboard("x{Enter}");
	expect(handleSubmit).toHaveBeenCalledOnce();
});

it("opens on a press, lets the caller take a key and chooses with the pointer without moving focus", async () => {
	const user = userEvent.setup();
	render(<Suggestions aria-label="City" options={cities} onKeyDown={stop} />);
	const city = screen.getByRole("combobox", { name: "City" });
	await user.click(city);
	expect(city).toHaveAttribute("aria-expanded", "true");
	fireEvent.change(city, { target: { value: "burg" } });
	await user.keyboard("{ArrowDown}{Enter}");
	expect(city).not.toHaveAttribute("aria-activedescendant");
	expect(fireEvent.mouseDown(screen.getByRole("listbox"))).toBe(false);
	await user.click(screen.getByRole("option", { name: "Hamburg" }));
	expect(city).toHaveValue("Hamburg");
	expect(city).toHaveFocus();
	expect(city).toHaveAttribute("aria-expanded", "false");
});

it("keeps the active option while options load and shows loading and empty messages only when open", async () => {
	const user = userEvent.setup();
	const view = (props: { loading?: boolean; options?: typeof cities; emptyLabel?: string }) => (
		<Suggestions aria-label="City" filter={false} loadingLabel="Loading cities…" options={[]} {...props} />
	);
	const { rerender } = render(view({ loading: true }));
	const city = screen.getByRole("combobox", { name: "City" });
	expect(status()).toBe("");
	await user.click(city);
	await user.keyboard("{ArrowDown}");
	expect(city).toHaveAttribute("aria-expanded", "true");
	expect(status()).toBe("Loading cities…");
	expect(screen.getByText("Loading cities…", { selector: "p" })).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByText("Loading cities…", { selector: "p" })).toBeVisible();
	rerender(view({ options: cities.slice(1) }));
	await user.keyboard("{ArrowUp}");
	rerender(view({ options: cities }));
	expect(selected()).toEqual([false, false, true]);
	// Each new active option scrolls once. A render that keeps it leaves the list where the user scrolled it.
	rerender(view({ loading: true, options: cities }));
	expect(scrolled.mock.contexts).toEqual([1, 2].map(() => screen.getAllByRole("option")[2]));
	rerender(view({ options: cities.slice(0, 2) }));
	expect(city).not.toHaveAttribute("aria-activedescendant");
	await user.type(city, "Q");
	expect(selected()).toHaveLength(2);
	rerender(view({ emptyLabel: "No matching cities", options: cities }));
	expect(status()).toBe("");
	rerender(view({ emptyLabel: "No matching cities" }));
	expect(status()).toBe("No matching cities");
	await user.type(city, " ", { initialSelectionStart: 0, initialSelectionEnd: 1 });
	expect(status()).toBe("");
	rerender(view({}));
	expect(city).toHaveAttribute("aria-expanded", "false");
	expect(screen.getByRole("listbox", { hidden: true }).parentElement).not.toBeVisible();
});

it("names the list like the field unless you name it", () => {
	render(
		<>
			<label htmlFor="city">Delivery city</label>
			<Suggestions id="city" options={cities} />
			<Suggestions aria-label="Region" autoComplete="address-level2" listLabel="Regions" options={cities} />
			<span id="stop">Stop</span>
			<Suggestions aria-labelledby="stop" options={cities} />
			<Suggestions aria-labelledby="stop" listLabel="Stops" options={cities} />
			<Suggestions listProps={{ "aria-label": "Stores" }} options={cities} />
			<Suggestions options={cities} />
		</>,
	);
	const lists = screen.getAllByRole("group", { hidden: true });
	const names = lists.map((list) => list.getAttribute("aria-label") ?? list.getAttribute("aria-labelledby"));
	expect(names).toEqual(["Delivery city", "Regions", "stop", "Stops", "Stores", null]);
	expect(lists[4]?.querySelectorAll("datalist:not([aria-label]) > option")).toHaveLength(3);
	expect(screen.getByRole("combobox", { name: "Region" })).toHaveAttribute("autocomplete", "address-level2");
});

it("stays closed when read-only or when the caller takes the press and forwards both events", async () => {
	const user = userEvent.setup();
	const events = vi.fn();
	const { rerender } = render(<Suggestions options={cities} readOnly onClick={events} onKeyDown={events} />);
	const city = screen.getByRole("combobox");
	await user.click(city);
	await user.keyboard("{ArrowDown}");
	expect([city.getAttribute("aria-expanded"), events.mock.calls.length]).toEqual(["false", 2]);
	rerender(<Suggestions options={cities} onClick={stop} />);
	await user.click(city);
	expect([city.getAttribute("aria-expanded"), stop.mock.calls.length]).toEqual(["false", 1]);
});
