import { type ComponentProps, createElement as h } from "react";

import Button from "@/components/actions/Button";
import DataGrid from "@/components/grid/DataGrid";
import Panel from "@/components/layout/Panel";
import type { DataGridColumn, DataGridLabels } from "@/types/grid";

interface Item {
	id: string;
	kind: string;
	units: number;
}

const kinds = ["Living room", "Kitchen", "Garden"];
const rows = Array.from({ length: 25 }, (_, index) => ({
	id: `A${String(index + 1)}`,
	kind: kinds[index % 3] ?? "",
	units: (index * 7) % 25,
}));

export const columns: DataGridColumn<Item>[] = [
	{
		id: "id",
		header: "Item",
		rowHeader: true,
		slot: "primary",
		sortable: true,
		cell: ({ id }) => h("a", { href: `#${id}` }, id),
		value: ({ id }) => id,
	},
	{ id: "kind", header: "Room", hideable: true, slot: "secondary", value: ({ kind }) => kind },
	{
		id: "units",
		header: "In stock",
		align: "end",
		hideable: true,
		slot: "amount",
		sortable: true,
		value: ({ units }) => units,
	},
];

const labels: DataGridLabels = {
	next: "Next page",
	pages: "Pages of items",
	previous: "Previous page",
	range: (first, last, total) => `${String(first)} to ${String(last)} of ${String(total)}`,
	columns: {
		button: "Columns",
		earlier: (name) => `Move ${name} earlier`,
		later: (name) => `Move ${name} later`,
		moved: (name, place, total) => `${name} is ${String(place)} of ${String(total)}`,
	},
	detail: (name) => `More about ${name}`,
	resize: (name) => `Width of ${name}`,
	selection: {
		all: (total) => `Pick all ${String(total)}`,
		clear: "Clear",
		count: (count) => `${String(count)} picked`,
		page: "Pick this page",
		row: (name) => `Pick ${name}`,
	},
};

/** A grid with all of its extras in a panel: the column menu, checkboxes, rows that open and lines that set the widths. The second row has no more to show. */
export const extras = (props: Partial<ComponentProps<typeof DataGrid<Item>>> = {}) =>
	h(
		Panel,
		{ fullWidth: true },
		h(DataGrid<Item>, {
			"aria-label": "Items",
			actions: (_, clear) => h(Button, { onClick: clear, variant: "primary" }, "Pack"),
			columns,
			detail: ({ id, kind }) =>
				id !== "A2" && h("p", { style: { margin: 0 } }, `${id} stands in the ${kind.toLowerCase()}`),
			labels,
			pageSize: 5,
			rowId: ({ id }) => id,
			rows,
			...props,
		}),
	);
