import { render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";

import CompareTable from "./CompareTable";

const props: ComponentProps<typeof CompareTable> = {
	items: [
		{ id: "solo", title: "Solo" },
		{
			action: <a href="/studio">Try Studio</a>,
			badge: "Popular",
			description: "€12",
			id: "studio",
			title: "Studio",
		},
	],
	label: "Plans",
	labels: { no: "Not included", yes: "Included" },
	rows: [
		{ group: "Invoices", label: "A month", values: { solo: 5, studio: "Unlimited" } },
		{ help: "In your words", label: "Reminders", values: { solo: false, studio: true } },
		{ label: "Tax", values: { studio: 0 } },
	],
};

it("reads as a table with a name for each row and column", () => {
	render(<CompareTable {...props} highlighted="studio" />);
	const table = within(screen.getByRole("region", { name: "Plans" })).getByRole("table", { name: "Plans" });
	expect(
		within(table)
			.getAllByRole("columnheader")
			.map(({ textContent }) => textContent),
	).toEqual(["Solo", "Studio€12Popular", "Invoices"]);
	expect(
		within(table)
			.getAllByRole("columnheader")
			.map((cell) => cell.getAttribute("abbr")),
	).toEqual(["Solo", "Studio", null]);
	expect(
		within(table)
			.getAllByRole("row")
			.slice(3)
			.map(({ textContent }) => textContent),
	).toEqual(["A month5Unlimited", "RemindersIn your wordsNot includedIncluded", "TaxNot included0"]);
	expect(screen.getByText("Invoices").closest("th")).toHaveAttribute("colspan", "3");
	expect(table).toHaveAttribute("data-highlighted", "true");
	expect(Array.from(table.querySelectorAll("[data-highlighted]"), ({ textContent }) => textContent)).toEqual([
		"Studio€12Popular",
		"Try Studio",
	]);
	expect(table.querySelectorAll(".baui-versus-no")).toHaveLength(2);
	expect(screen.getByRole("region").getAttribute("style")).toBe("--baui-versus-count: 2; --baui-versus-place: 1;");
});

it("marks no column on its own, and leaves out steps nobody has", () => {
	const items = props.items.map(({ id, title }) => ({ id, title }));
	render(<CompareTable {...props} className="own" id="plans" items={items} tabIndex={-1} />);
	expect(screen.getAllByRole("row")).toHaveLength(5);
	expect(document.querySelectorAll("[data-highlighted]")).toHaveLength(0);
	expect(document.querySelector("#plans")).toHaveClass("baui-versus", "own");
	expect(screen.getByRole("region")).toHaveAttribute("tabindex", "-1");
});

it("keeps two rows with one name in different groups apart", () => {
	const error = vi.spyOn(console, "error").mockImplementation(vi.fn());
	const rows = ["Email", "Phone"].map((group) => ({ group, label: "Answer within", values: { solo: group } }));
	render(<CompareTable {...props} rows={rows} />);
	expect(screen.getAllByRole("rowheader", { name: "Answer within" })).toHaveLength(2);
	expect(error).not.toHaveBeenCalled();
	error.mockRestore();
});
