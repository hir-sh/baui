import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { watchLists } from "@tests/lists/openList";
import { field, form, many, picks } from "@tests/lists/order";
import { expect, it, vi } from "vitest";

import Combobox from "@/components/forms/Combobox";

watchLists();

const adds = { ...many, createLabel: (text: string) => `Add "${text}"` };
const offers = () => screen.queryAllByRole("option").map(({ textContent }) => textContent);

it("takes an entry of one's own, once there is a text that no entry has", async () => {
	const user = userEvent.setup();
	const handleValue = vi.fn();
	render(form(<Combobox {...adds} onValueChange={handleValue} />));
	await user.click(field());
	expect(offers()).not.toContain('Add ""');
	await user.type(field(), "gift");
	expect(offers()).toEqual(["Gift"]);
	await user.clear(field());
	await user.type(field(), " Birthday ");
	expect(offers()).toEqual(['Add "Birthday"']);
	await user.keyboard("{ArrowDown}{Enter}");
	expect(handleValue).toHaveBeenLastCalledWith(["Birthday"]);
	expect(screen.getByRole("listitem")).toHaveTextContent("Birthday");
	expect(picks("label")).toEqual(["Birthday"]);
});

it("offers matches before an own entry", async () => {
	const user = userEvent.setup();
	render(form(<Combobox {...adds} />));
	await user.type(field(), "gif");
	expect(offers()).toEqual(["Gift", 'Add "gif"']);
});

it("offers nothing that is there already, as a name, a value or a pick", async () => {
	const user = userEvent.setup();
	const options = [
		{ label: "Gift", value: "g-1" },
		{ label: "Rush order", value: "rush" },
		{ label: "Rush order", value: "rush-2" },
	];
	render(form(<Combobox {...adds} options={options} />));
	const offersFor = async (text: string) => {
		await user.clear(field());
		await user.type(field(), text);
		return offers();
	};
	expect(await offersFor("RUSH ORDER"), "Two entries share this name").toEqual(["Rush order", "Rush order"]);
	expect(await offersFor("g-1"), "Another entry has this value").toEqual([]);
	expect(await offersFor("Birthday")).toEqual(['Add "Birthday"']);
	await user.keyboard("{ArrowDown}{Enter}");
	expect(await offersFor("birthday"), "It is picked already").toEqual([]);
	await user.keyboard("{Enter}");
	expect(picks("label")).toEqual(["Birthday"]);
});

it("does not count the own entry as a result", async () => {
	const user = userEvent.setup();
	const resultsLabel = (count: number) => `${String(count)} found`;
	render(form(<Combobox {...adds} emptyLabel="No such label" resultsLabel={resultsLabel} />));
	await user.type(field(), "gif");
	expect(screen.getByText("1 found")).toBeInTheDocument();
	await user.type(field(), "x");
	expect(screen.getAllByText("No such label")).not.toHaveLength(0);
	expect(offers()).toEqual(['Add "gifx"']);
});
