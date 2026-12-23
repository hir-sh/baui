import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { watchLists } from "@tests/lists/openList";
import { expect, it, vi } from "vitest";

import Suggestions from "@/components/forms/Suggestions";

watchLists();

const cities = [{ value: "Freiburg" }, { value: "Frankfurt" }, { value: "Hamburg" }];
const selected = () => screen.getAllByRole<HTMLOptionElement>("option").map((option) => option.selected);

it("tells an option with an empty value from no option and a group from an option of the same name", async () => {
	const user = userEvent.setup();
	const failed = vi.spyOn(console, "error");
	const places = [
		{ value: "", label: "Everywhere" },
		{ value: "Bremen" },
		{ label: "Bremen", options: [{ value: "Bremen Nord" }, { value: "Verden" }] },
	];
	render(<Suggestions aria-label="Place" options={places} />);
	const place = screen.getByRole("combobox");
	expect(place).not.toHaveAttribute("aria-activedescendant");
	await user.click(place);
	expect(place).not.toHaveAttribute("aria-activedescendant");
	await user.keyboard("{ArrowDown}");
	expect(place).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Everywhere" }).id);
	const names = () => screen.getAllByRole("option").map((option) => option.textContent);
	await user.keyboard("bremen");
	expect(names()).toEqual(["Bremen", "Bremen Nord"]);
	await user.keyboard(" n");
	expect(names()).toEqual(["Bremen Nord"]);
	fireEvent.change(place, { target: { value: "verden" } });
	expect(within(screen.getByRole("group", { name: "Bremen" })).getAllByRole("option")).toHaveLength(1);
	expect(names()).toEqual(["Verden"]);
	expect(failed).not.toHaveBeenCalled();
});

it("opens with every option, starts the arrows at the one the field holds and narrows the list once someone types", async () => {
	const user = userEvent.setup();
	render(<Suggestions aria-label="City" defaultValue="Frankfurt" options={cities} />);
	const city = screen.getByRole("combobox", { name: "City" });
	await user.click(city);
	expect(selected()).toEqual([false, false, false]);
	await user.keyboard("{Escape}{ArrowDown}");
	expect(selected()).toEqual([false, false, true]);
	await user.keyboard("{Escape}{ArrowUp}");
	expect(selected()).toEqual([true, false, false]);
	await user.type(city, "{Backspace}");
	expect(selected()).toEqual([false]);
});

it("puts an icon before the text and keeps the list on the field", async () => {
	const user = userEvent.setup();
	render(<Suggestions aria-label="City" options={cities} start={<svg data-testid="icon" />} type="search" />);
	const city = screen.getByRole("combobox", { name: "City" });
	expect(screen.getByTestId("icon").parentElement?.nextElementSibling).toBe(city);
	await user.click(city);
	expect(city).toHaveAttribute("aria-expanded", "true");
});
