import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ComponentProps } from "react";

import DataGrid from "@/components/grid/DataGrid";
import type { DataGridColumn, DataGridLabels } from "@/types/grid";

export interface Item {
	id: number;
	name: string;
	units: number | null;
}

export type Props = ComponentProps<typeof DataGrid<Item>>;
// Each test passes only the props it is about, and the page size a server needs.
type Some<Each> = Each extends unknown ? Partial<Each> & Pick<Each, keyof Each & ("pageSize" | "server")> : never;

export const labels: DataGridLabels = {
	pages: "Pages of items",
	previous: "Previous page",
	next: "Next page",
	page: (page) => `Page ${String(page)}`,
	range: (first, last, total) =>
		`${String(first)}–${String(last)} of ${total === undefined ? "many" : String(total)}`,
	pageSize: "Per page",
	loading: "Loading items",
};

const columns: DataGridColumn<Item>[] = [
	{
		id: "id",
		header: "Item",
		slot: "id",
		rowHeader: true,
		value: ({ id }) => id,
		cell: ({ id }) => `#${String(id)}`,
	},
	{ id: "name", header: "Name", slot: "primary", value: ({ name }) => name, sortable: true },
	{
		id: "units",
		header: "In stock",
		slot: "field",
		value: ({ units }) => units,
		sortable: true,
		firstDirection: "descending",
	},
];

export const rows: Item[] = [
	{ id: 1, name: "Mug 10", units: 4 },
	{ id: 2, name: "mug 9", units: null },
	{ id: 3, name: "Lamp", units: 12 },
	{ id: 4, name: "Desk", units: 4 },
	{ id: 5, name: "Chair", units: 0 },
];

export const grid = (props: Some<Props> = {}) => (
	<DataGrid
		aria-label="Items"
		columns={columns}
		labels={labels}
		lang="en"
		rowId={({ id }) => String(id)}
		rows={rows}
		{...props}
	/>
);

export const setup = (props?: Some<Props>) => {
	const view = render(grid(props));
	return {
		...view,
		update: (next?: Some<Props>) => {
			view.rerender(grid(next));
		},
		user: userEvent.setup(),
	};
};

export const ids = () =>
	screen
		.queryAllByRole("rowheader")
		.map((cell) => cell.textContent.replace("#", ""))
		.join("");
export const header = (name: string) => screen.getByRole("columnheader", { name });
export const press = (name: string) => screen.getByRole("button", { name });
export const status = (container: Element) => container.querySelector("[aria-live=polite]")?.textContent;
