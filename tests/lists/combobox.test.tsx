import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { scrolled, watchLists } from "@tests/lists/openList";
import { active, field, form, many, names, one, picks, show, status, submit } from "@tests/lists/order";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";

import Combobox from "@/components/forms/Combobox";

watchLists();

it("offers a native select until scripts load and keeps what people chose there", () => {
	const tree = show({ id: "customer", placeholder: "Choose", required: true, ref: createRef() });
	const container = document.body.appendChild(document.createElement("div"));
	container.innerHTML = renderToString(tree);
	const select = within(container).getByRole<HTMLSelectElement>("combobox", { name: "Customer" });
	expect([select.id, select.required, select.value]).toEqual(["customer", true, ""]);
	expect(Array.from(select.options, ({ disabled, text }) => (disabled ? `${text} (off)` : text))).toEqual([
		"Choose",
		"Maya Bennett, maya@example.com",
		"Omar Haddad, omar@example.com",
		"Nadia Rahman (off)",
		"Noé Park",
	]);
	select.value = "c2";
	expect(within(container).getByRole("form")).toBeValid();
	select.focus();
	const failed = vi.spyOn(console, "error");
	render(tree, { container, hydrate: true });
	expect(failed).not.toHaveBeenCalled();
	expect(field()).toHaveValue("Omar Haddad");
	expect(field()).toHaveFocus();
	expect(field()).toHaveAttribute("id", "customer");
	expect(picks()).toEqual(["c2"]);
});

it("leaves the picks and the focus alone when nobody touched the native select", () => {
	const container = document.body.appendChild(document.createElement("div"));
	const handleValue = vi.fn();
	const { "aria-label": label, ...props } = one;
	const tree = form(
		<>
			<label htmlFor="who">{label}</label>
			<Combobox {...props} defaultValue="c1" id="who" onValueChange={handleValue} />
		</>,
	);
	container.innerHTML = renderToString(tree);
	const select = within(container).getByLabelText<HTMLSelectElement>(label);
	expect([select.value, select.options[0]?.text]).toEqual(["c1", ""]);
	render(tree, { container, hydrate: true });
	expect([field().value, ...picks()]).toEqual(["Maya Bennett", "c1"]);
	expect(field()).not.toHaveFocus();
	expect(handleValue).not.toHaveBeenCalled();
	fireEvent.click(field());
	expect(screen.getByRole("listbox", { name: label })).toBeVisible();
});

it.each([
	["another pick of the same number", ["sale", "gift"], ["Sale", "Gift"]],
	["fewer picks", ["old"], ["old"]],
])("submits several picks before scripts load, also unavailable ones, and keeps %s", (_, chosen, tags) => {
	const container = document.body.appendChild(document.createElement("div"));
	const options = [{ value: "sale", label: "Sale", disabled: true }, ...many.options.slice(1)];
	const tree = form(<Combobox {...many} defaultValue={["sale", "old"]} options={options} />);
	// A server that speaks another language than the browser joins two picks with another word.
	const { ListFormat } = Intl;
	const german = vi.spyOn(Intl, "ListFormat").mockImplementation(
		class extends ListFormat {
			constructor() {
				super("de");
			}
		},
	);
	container.innerHTML = renderToString(tree);
	german.mockRestore();
	expect(picks("label")).toEqual(["sale", "old"]);
	const select = within(container).getByRole<HTMLSelectElement>("listbox", { name: "Labels" });
	expect(Array.from(select.options, ({ text }) => text)).toEqual(["Sale", "New", "Gift", "old"]);
	expect(select.querySelector(":disabled")).toBeNull();
	expect(screen.queryByRole("list")).toBeNull();
	for (const option of select.options) {
		option.selected = chosen.includes(option.value);
	}
	const failed = vi.spyOn(console, "error");
	render(tree, { container, hydrate: true });
	expect(failed).not.toHaveBeenCalled();
	expect(picks("label")).toEqual(chosen);
	expect(
		within(container)
			.getAllByRole("listitem")
			.map(({ textContent }) => textContent),
	).toEqual(tags);
});

it("offers an empty choice of its own in the native select only when no entry stands for it", () => {
	const nobody = [
		{ value: "", label: "Nobody" },
		{ value: "c4", label: "Noé Park" },
	];
	const page = document.createElement("div");
	page.innerHTML = renderToString(show({ options: nobody }));
	expect(Array.from(page.querySelectorAll("option"), ({ text }) => text)).toEqual(["Nobody", "Noé Park"]);
});

it("brings back the first picks with a form reset unless a listener cancels it", async () => {
	const user = userEvent.setup();
	const handleValue = vi.fn();
	const { rerender } = render(show({ defaultValue: "c1", onValueChange: handleValue }));
	const reset = screen.getByRole("button", { name: "Reset" });
	await user.click(reset);
	await user.click(field());
	await user.keyboard("oma{Enter}");
	screen.getByRole("form").addEventListener(
		"reset",
		(event) => {
			event.preventDefault();
		},
		{ once: true },
	);
	await user.click(reset);
	await new Promise((resolve) => {
		setTimeout(resolve, 5);
	});
	expect(picks()).toEqual(["c2"]);
	await user.click(reset);
	await waitFor(() => {
		expect(picks()).toEqual(["c1"]);
	});
	expect(field()).toHaveValue("Maya Bennett");
	expect(handleValue.mock.calls).toEqual([["c2"], ["c1"]]);
	rerender(form(null));
	fireEvent.reset(screen.getByRole("form"));
});

it("returns to the first value on reset when the caller controls it, and holds several picks through it", async () => {
	const user = userEvent.setup();
	const handleValue = vi.fn();
	const view = (value: string) => (
		<>
			{show({ onValueChange: handleValue, value })}
			<form aria-label="Tags">
				<Combobox {...many} defaultValue={["sale", "new"]} />
			</form>
		</>
	);
	const { rerender } = render(view("c1"));
	rerender(view("c2"));
	await user.click(screen.getByRole("button", { name: "Reset" }));
	await waitFor(() => {
		expect(handleValue.mock.calls).toEqual([["c1"]]);
	});
	const tags = screen.getByRole<HTMLFormElement>("form", { name: "Tags" });
	tags.reset();
	expect(new FormData(tags).getAll("label")).toEqual(["sale", "new"]);
});

it("shows results from a server with loading, error and empty texts and remembers picked labels", async () => {
	const user = userEvent.setup();
	const texts = { loadingLabel: "Loading…", filter: false, value: "c1" };
	const { rerender } = render(show(texts));
	await user.click(field());
	await user.keyboard("park");
	expect(names()).toHaveLength(4);
	rerender(show({ ...texts, loading: true }));
	expect([status(), active()]).toEqual(["Loading…", undefined]);
	rerender(show({ ...texts, options: [{ value: "c4", label: "Noé Park" }] }));
	expect(active()).toBe("Noé Park");
	rerender(show({ ...texts, errorLabel: "Could not load", options: [] }));
	expect([status(), field().getAttribute("aria-expanded")]).toEqual(["Could not load", "true"]);
	rerender(show({ ...texts, options: [] }));
	expect(status()).toBe("No customers");
	// Enter without a match only puts the picked name back. A controlled value stays until the caller changes it.
	await user.keyboard("{Enter}");
	expect([field().value, status(), ...picks()]).toEqual(["Maya Bennett", "", "c1"]);
	expect(submit).not.toHaveBeenCalled();
	await user.click(field());
	rerender(show({ filter: false, loading: true, options: [], value: "c1" }));
	expect(field()).toHaveAttribute("aria-expanded", "false");
	rerender(show({ ...texts, value: "c9" }));
	expect(field()).toHaveValue("c9");
	await user.click(field());
	await user.keyboard("omar{Enter}");
	expect(picks()).toEqual(["c9"]);
});

it("asks for a pick when required and lets nobody change a locked field", async () => {
	const user = userEvent.setup();
	const single = render(show({ required: true }));
	expect(field().required).toBe(true);
	await user.type(field(), "maya{Enter}");
	expect(field().required).toBe(false);
	single.unmount();
	const { rerender } = render(form(<Combobox {...many} required />));
	expect([field().required, field().getAttribute("aria-required")]).toEqual([true, "true"]);
	await user.click(field());
	await user.keyboard("{ArrowUp}{Enter}{Alt>}{ArrowUp}{/Alt}");
	expect([field().required, field().getAttribute("aria-required")]).toEqual([false, "true"]);
	expect(field()).toHaveAttribute("aria-expanded", "false");
	await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
	expect(field()).toHaveAttribute("aria-expanded", "true");
	expect(scrolled).toHaveBeenLastCalledWith({ block: "nearest" });
	for (const lock of [{ readOnly: true }, { disabled: true }]) {
		rerender(form(<Combobox {...many} {...lock} />));
		await user.click(field());
		expect(field().disabled).toBe(lock.disabled === true);
		expect(screen.queryByRole("button", { name: "Remove Gift" })).toBeNull();
		expect(screen.getByRole("listitem")).toHaveTextContent("Gift");
	}
	expect(picks("label")).toEqual([]);
});

it("announces a failed or empty search over an older pick, but keeps the pick while entries load", async () => {
	const user = userEvent.setup();
	const view = (props: { errorLabel?: string; loading?: boolean; options?: typeof many.options }) =>
		form(<Combobox {...many} filter={false} loadingLabel="Loading…" {...props} />);
	const { rerender } = render(view({}));
	await user.click(field());
	await user.click(screen.getByRole("option", { name: "New" }));
	expect(status()).toBe("New");
	await user.keyboard("{ArrowDown}");
	rerender(view({ loading: true }));
	expect(status()).toBe("New");
	rerender(view({ errorLabel: "Could not load" }));
	expect(status()).toBe("Could not load");
	rerender(view({ options: [] }));
	expect(status()).toBe("No labels");
	await user.keyboard("{Escape}");
	expect(status()).toBe("New");
});
