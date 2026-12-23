import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { prevented, watchLists } from "@tests/lists/openList";
import { active, change, customers, field, form, many, names, picks, show, status, submit } from "@tests/lists/order";
import { expect, it, vi } from "vitest";

import Combobox from "./Combobox";

watchLists();

it("finds an entry by any line, picks the first match with Enter and submits its value", async () => {
	const user = userEvent.setup();
	const [handleValue, handleQuery] = [vi.fn(), vi.fn()];
	render(
		show({
			className: "wide",
			onQueryChange: handleQuery,
			onValueChange: handleValue,
			resultsLabel: (count) => `${String(count)} found`,
		}),
	);
	expect(field()).toHaveClass("baui-input", "baui-suggestions", "wide");
	expect([field().getAttribute("autocorrect"), field().getAttribute("spellcheck")]).toEqual(["off", "false"]);
	expect(field()).not.toHaveFocus();
	await user.click(field());
	expect(names()).toEqual([
		"MBMaya Bennett maya@example.com",
		"Omar Haddad omar@example.com",
		"Nadia Rahman",
		"Noé Park",
	]);
	const icons = screen.getAllByRole("option").map((option) => option.querySelectorAll("span[aria-hidden]").length);
	expect(icons).toEqual([1, 0, 0, 0]);
	expect(screen.getByRole("listbox")).not.toHaveAttribute("aria-multiselectable");
	expect(active()).toBeUndefined();
	expect(status()).toBe("4 found");
	await user.keyboard("OMAR@");
	expect(names()).toEqual(["Omar Haddad omar@example.com"]);
	expect(active()).toBe("Omar Haddad omar@example.com");
	expect(screen.getByRole("group", { name: "Berlin" })).toContainElement(screen.getByRole("option"));
	await user.keyboard("{Enter}");
	expect(field()).toHaveValue("Omar Haddad");
	expect(field()).toHaveAttribute("aria-expanded", "false");
	expect(handleValue).toHaveBeenCalledExactlyOnceWith("c2");
	expect(change).toHaveBeenCalledExactlyOnceWith(["c2"]);
	expect(status()).toBe("Omar Haddad");
	expect(handleQuery.mock.calls.flat()).toEqual(["O", "OM", "OMA", "OMAR", "OMAR@", ""]);
	expect(submit).not.toHaveBeenCalled();
	await user.keyboard("{Enter}");
	expect(submit).toHaveBeenCalledOnce();
	// The list opens again with every entry, at the picked one.
	await user.keyboard("{ArrowDown}");
	expect([names().length, active()]).toEqual([4, "Omar Haddad omar@example.com"]);
	expect(Array.from(document.querySelectorAll('[data-active=""]'), (option) => option.textContent)).toEqual([
		active(),
	]);
	// Opening the list ends the news about the last pick.
	expect(status()).toBe("4 found");
	await user.keyboard("{ArrowDown}");
	expect(active()).toBe("Noé Park");
	await user.keyboard("{ArrowDown}{ArrowUp}{Enter}");
	expect(picks()).toEqual(["c4"]);
	// Picking the same entry again changes nothing.
	expect(status()).toBe("Noé Park");
	await user.click(field());
	expect(status()).toBe("4 found");
	await user.click(screen.getByRole("option", { name: "Noé Park" }));
	expect([field().value, handleValue.mock.calls.length]).toEqual(["Noé Park", 2]);
});

it("keeps only picks: an exact name counts, cleared text clears and other text goes", async () => {
	const user = userEvent.setup();
	const handleBlur = vi.fn();
	const { rerender } = render(show({ defaultValue: "c1", onBlur: handleBlur }));
	const leave = async (keys: string) => {
		await user.click(field());
		await user.keyboard(keys);
		await user.click(document.body);
		return [field().value, ...picks()];
	};
	expect(await leave("nobody")).toEqual(["Maya Bennett", "c1"]);
	expect(await leave("noe park")).toEqual(["Noé Park", "c4"]);
	expect(await leave("oma")).toEqual(["Noé Park", "c4"]);
	expect(await leave("nadia rahman")).toEqual(["Noé Park", "c4"]);
	expect(await leave("maya{Escape}")).toEqual(["Noé Park", "c4"]);
	expect(prevented).toHaveBeenLastCalledWith(true);
	expect(await leave("{Backspace}")).toEqual(["", ""]);
	expect(handleBlur).toHaveBeenCalledTimes(6);
	expect(change).toHaveBeenCalledTimes(2);
	// Tab picks the match for typed text on the way out.
	await user.click(field());
	await user.keyboard("oma{Tab}");
	expect([field().value, ...picks()]).toEqual(["Omar Haddad", "c2"]);
	expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
	await user.tab({ shift: true });
	await user.keyboard("{Escape}");
	expect(prevented).toHaveBeenLastCalledWith(false);
	await user.keyboard("{ArrowDown}{ArrowDown}{Tab}");
	expect(picks()).toEqual(["c2"]);
	// A caller that handles Tab itself keeps the typed text.
	rerender(
		show({
			onKeyDown: (event) => {
				event.preventDefault();
			},
		}),
	);
	await user.click(field());
	await user.paste("maya");
	await user.keyboard("{Tab}");
	expect([field().value, ...picks()]).toEqual(["maya", "c2"]);
});

it("takes several picks, shows them as tags and moves focus on when one goes", async () => {
	const user = userEvent.setup();
	const handleValue = vi.fn();
	render(form(<Combobox {...many} aria-describedby="help" onValueChange={handleValue} />));
	expect(field()).toHaveAttribute("aria-describedby", "help");
	expect(field().required).toBe(false);
	expect(screen.queryByRole("list")).toBeNull();
	await user.click(field());
	expect(screen.getByRole("listbox", { name: "Labels" })).toHaveAttribute("aria-multiselectable", "true");
	await user.keyboard("gi{Enter}");
	expect([field().value, names().length, active()]).toEqual(["", 3, "Gift"]);
	await user.click(screen.getByRole("option", { name: "Sale" }));
	await user.click(screen.getByRole("option", { name: "New" }));
	expect(field()).toHaveFocus();
	expect(picks("label")).toEqual(["gift", "sale", "new"]);
	expect(handleValue).toHaveBeenLastCalledWith(["gift", "sale", "new"]);
	expect(field()).toHaveAccessibleDescription("Gift, Sale, and New");
	expect(status()).toBe("Gift, Sale, and New");
	await user.click(screen.getByRole("option", { name: "New", selected: true }));
	expect(picks("label")).toEqual(["gift", "sale"]);
	await user.keyboard("new{Tab}");
	const list = within(screen.getByRole("list", { name: "Labels" }));
	const remove = (label: string) => list.getByRole("button", { name: `Remove ${label}` });
	await user.click(remove("Sale"));
	expect(remove("New")).toHaveFocus();
	await user.click(remove("New"));
	expect(remove("Gift")).toHaveFocus();
	expect(status()).toBe("Gift");
	await user.keyboard("{Enter}");
	expect(field()).toHaveFocus();
	expect([picks("label"), field().getAttribute("aria-expanded")]).toEqual([[], "false"]);
	expect(change).toHaveBeenLastCalledWith([]);
});

it("takes back the last pick with Backspace in the empty field, but not while the key is held", async () => {
	const user = userEvent.setup();
	render(
		form(
			<Combobox
				{...many}
				defaultValue={["sale", "new"]}
				pickedLabel={(found) => `${String(found.length)} picked`}
			/>,
		),
	);
	expect(field()).toHaveValue("");
	expect(field().getAttribute("aria-describedby")).toMatch(/^\S+$/u);
	await user.click(field());
	await user.keyboard("a{Backspace}");
	expect(picks("label")).toEqual(["sale", "new"]);
	fireEvent.keyDown(field(), { key: "Backspace", repeat: true });
	expect(picks("label")).toEqual(["sale", "new"]);
	await user.keyboard("{Backspace}");
	expect([picks("label"), status()]).toEqual([["sale"], "1 picked"]);
	// Typing ends the news about the last pick.
	await user.keyboard("n");
	expect(status()).toBe("");
	await user.keyboard("{Backspace}{Backspace}{Backspace}");
	expect(picks("label")).toEqual([]);
});

it("stays closed when the caller takes the press and offers an entry for no pick", async () => {
	const user = userEvent.setup();
	const stop = vi.fn((event: { preventDefault: () => void }) => {
		event.preventDefault();
	});
	const nobody = [{ value: "", label: "Nobody" }, ...customers];
	const { rerender } = render(show({ onClick: stop, options: nobody }));
	await user.click(field());
	expect([field().value, field().getAttribute("aria-expanded")]).toEqual(["Nobody", "false"]);
	rerender(show({ options: nobody }));
	await user.click(field());
	await user.click(screen.getByRole("option", { name: "Nadia Rahman" }));
	expect(field()).toHaveValue("Nobody");
	await user.click(screen.getByRole("option", { name: "Noé Park" }));
	expect(picks()).toEqual(["c4"]);
	await user.clear(field());
	await user.click(document.body);
	expect([field().value, ...picks()]).toEqual(["Nobody", ""]);
});
