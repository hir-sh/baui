import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { channels, labels, series } from "@tests/chartData";
import { expect, test } from "vitest";

import Chart from "@/components/charts/Chart";

test("links to exact values instead of repeating the table when a destination is provided", () => {
	render(<Chart {...series} detailsHref="#readings" overview />);
	expect(screen.getByRole("link", { name: labels.detailsLabel })).toHaveAttribute("href", "#readings");
	expect(screen.getByRole("figure").querySelector("details")).toBeNull();
	expect(screen.queryByRole("table", { hidden: true })).toBeNull();
});

test("discloses all samples with localized amounts, a caption, and row and column headers", async () => {
	const user = userEvent.setup();
	render(<Chart {...series} />);
	const button = screen.getByText(labels.detailsLabel);
	expect(button.closest("details")).not.toHaveAttribute("open");
	await user.click(button);
	const table = screen.getByRole("table", { name: labels.caption });
	expect(table.querySelector("caption")).toHaveClass("baui-sr");
	const columns = within(table).getAllByRole("columnheader");
	expect(columns.map((cell) => cell.textContent)).toEqual(["Day", "Power", "Previous week"]);
	for (const cell of columns) {
		expect(cell).toHaveAttribute("scope", "col");
	}
	const dates = within(table).getAllByRole("rowheader");
	expect(dates.map((cell) => cell.textContent)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri"]);
	for (const day of dates) {
		expect(day).toHaveAttribute("scope", "row");
	}
	expect(
		within(table)
			.getAllByRole("cell")
			.map((cell) => cell.textContent),
	).toEqual(["40 W", "20 W", "100 W", "50 W", "160 W", "140 W", "40 W", "110 W", "40 W", "0 W"]);
});

test("omits the comparison column for a single series and preserves decimal precision", async () => {
	render(<Chart {...labels} data={[{ label: "Sat", value: 13.125 }]} />);
	await userEvent.click(screen.getByText(labels.detailsLabel));
	expect(screen.getAllByRole("columnheader")).toHaveLength(2);
	expect(screen.getByRole("cell")).toHaveTextContent("13.125");
});

test("names missing values and keeps the comparison column in every row", async () => {
	const data = [
		{ label: "Sat", value: null, comparison: 4 },
		{ label: "Sun", value: 0 },
	];
	const { rerender } = render(<Chart {...labels} comparisonLabel="Last week" data={data} missingLabel="No data" />);
	await userEvent.click(screen.getByText(labels.detailsLabel));
	const cells = () => screen.getAllByRole("cell").map((cell) => cell.textContent);
	expect(cells()).toEqual(["No data", "4", "0", "No data"]);
	rerender(<Chart {...labels} comparisonLabel="Last week" data={data} />);
	expect(cells()).toEqual(["–", "4", "0", "–"]);
});

const table = () =>
	Array.from(screen.getByRole<HTMLTableElement>("table").rows, ({ cells }) =>
		Array.from(cells, ({ textContent }) => textContent).join(" | "),
	);

test("gives every series a column, and a stack its total first", async () => {
	const { rerender } = render(<Chart {...channels} variant="bar" />);
	await userEvent.click(screen.getByText(labels.detailsLabel));
	expect(table()).toEqual([
		"Day | Online store | Shops | Marketplace",
		"Mon | 30 | 20 | 10",
		"Tue | 50 | 25 | –",
		"Wed | 40 | 0 | 20",
	]);
	const data = [
		{ label: "Q1", values: { online: 0.1, shop: 0.2 } },
		{ label: "Q2", values: { online: 3, shop: -1, market: null } },
		{ label: "Q3", values: {} },
	];
	rerender(<Chart {...channels} data={data} variant="bar" stacked />);
	expect(table(), "Sums without rounding noise").toEqual([
		"Day | Orders | Online store | Shops | Marketplace",
		"Q1 | 0.3 | 0.1 | 0.2 | –",
		"Q2 | 2 | 3 | -1 | –",
		"Q3 | – | – | – | –",
	]);
});
