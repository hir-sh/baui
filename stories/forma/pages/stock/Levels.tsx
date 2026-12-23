import { useMemo } from "react";

import * as Ui from "../../../../src";
import { image, products, reorderLevel } from "../../data";
import { type Copy, useCopy } from "../../locale";

type Item = (typeof products)[number];

const sum = (items: readonly Item[], value: (item: Item) => number) =>
	items.reduce((total, item) => total + value(item), 0);
const worth = ({ price, stock }: Item) => price * stock;

const columnsOf = (t: Copy): Ui.DataGridColumn<Item>[] => {
	const { f, levels } = t;
	const count = (id: string, header: string, value: (item: Item) => number) => ({
		id,
		header,
		value,
		align: "end" as const,
		cell: (item: Item) => f.count(value(item)),
		firstDirection: "descending" as const,
		footer: (items: readonly Item[]) => f.count(sum(items, value)),
		slot: "field" as const,
		sortable: true,
	});
	return [
		{
			id: "product",
			header: levels.product,
			value: ({ id }) => t.products.names[id],
			cell: ({ id }) => (
				<span className="store-person">
					<img alt="" className="store-thumb" src={image(id)} /> <span>{t.products.names[id]}</span>
				</span>
			),
			footer: levels.total,
			rowHeader: true,
			slot: "primary",
			sortable: true,
		},
		{
			id: "category",
			header: levels.category,
			slot: "secondary",
			value: ({ category }) => t.products.category[category],
		},
		{
			id: "status",
			header: levels.status,
			cell: ({ stock }) => (
				<Ui.Badge tone={stock < reorderLevel ? "warning" : "success"}>
					{stock < reorderLevel ? levels.low : levels.enough}
				</Ui.Badge>
			),
			slot: "status",
		},
		{ ...count("stock", levels.stock, ({ stock }) => stock), firstDirection: "ascending" },
		count("sold", levels.sold, ({ sold }) => sold[0]),
		{
			id: "value",
			header: levels.value,
			align: "end",
			value: worth,
			cell: (item) => f.money(worth(item)),
			firstDirection: "descending",
			footer: (items) => f.money(sum(items, worth)),
			slot: "field",
			sortable: true,
		},
	];
};

/** Every product with its stock, the lowest first. */
export const Levels = () => {
	const t = useCopy();
	const columns = useMemo(() => columnsOf(t), [t]);
	return (
		<Ui.Panel aria-labelledby="levels-title" fullWidth>
			<Ui.PanelHeader>
				<Ui.Heading id="levels-title">{t.levels.title}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.DataGrid
				aria-labelledby="levels-title"
				columns={columns}
				defaultSort={{ column: "stock", direction: "ascending" }}
				labels={t.levels.grid}
				lang={t.f.locale}
				rowId={({ id }) => id}
				rows={products}
			/>
		</Ui.Panel>
	);
};
