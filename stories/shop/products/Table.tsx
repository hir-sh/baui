import { useMemo } from "react";

import * as Ui from "../../../src";
import { groups, type Product } from "../data/products";
import { sold, weekly } from "../data/stats";
import { gridLabels } from "../gridLabels";
import { Thumb } from "../parts";
import { tell, useShop } from "../shop";
import { type Texts, useText } from "../text";
import { NumberCell } from "./NumberCell";
import { StockBadge } from "./StockBadge";

type Column = Ui.DataGridColumn<Product>;

const factColumns = ({ count, of, say }: Texts): Column[] => [
	{
		id: "name",
		header: say("Product", "المنتج"),
		rowHeader: true,
		slot: "primary",
		sortable: true,
		value: ({ name }) => of(name),
		cell: (product) => (
			<>
				<Thumb product={product} />
				<Ui.Link href={`#products/${product.id}`}>{of(product.name)}</Ui.Link>
			</>
		),
	},
	{
		id: "group",
		header: say("Group", "المجموعة"),
		slot: "secondary",
		value: ({ group }) => of(groups[group]),
	},
	{
		id: "weeks",
		header: say("Last 12 weeks", "آخر ١٢ أسبوعًا"),
		slot: "field",
		cell: (product) => (
			<Ui.Sparkline
				label={say(
					`${count(sold(product, -83, 0))} sold in 12 weeks`,
					`بيعت ${count(sold(product, -83, 0))} خلال ١٢ أسبوعًا`,
				)}
				values={weekly(product)}
			/>
		),
	},
	{
		id: "sold",
		header: say("Sold", "المبيع"),
		align: "end",
		firstDirection: "descending",
		slot: "field",
		sortable: true,
		value: (product) => sold(product, -83, 0),
		cell: (product) => count(sold(product, -83, 0)),
	},
];

const changeColumns = ({ of, say }: Texts, { save }: ReturnType<typeof useShop>): Column[] => [
	{
		id: "stock",
		header: say("Stock", "المخزون"),
		slot: "field",
		sortable: true,
		value: ({ stock }) => stock,
		cell: (product) => (
			<NumberCell
				label={say(`Stock of ${of(product.name)}`, `مخزون ${of(product.name)}`)}
				min={0}
				name="stock"
				step={1}
				value={product.stock}
				onSave={(next) => {
					save({ ...product, stock: next });
					tell(say("Stock saved", "حُفظ المخزون"), { tone: "success" });
				}}
			/>
		),
	},
	{
		id: "price",
		header: say("Price in £", "السعر بالجنيه"),
		slot: "field",
		sortable: true,
		value: ({ price }) => price,
		cell: (product) => (
			<NumberCell
				label={say(`Price of ${of(product.name)}`, `سعر ${of(product.name)}`)}
				min={0.01}
				name="price"
				step={0.01}
				value={product.price}
				onSave={(next) => {
					save({ ...product, price: next });
					tell(say("Price saved", "حُفظ السعر"), { tone: "success" });
				}}
			/>
		),
	},
	{
		id: "state",
		header: say("Status", "الحالة"),
		slot: "status",
		cell: (product) => <StockBadge product={product} />,
	},
];

/** All products as rows. Stock and price change right here. */
export const Table = ({ list }: { list: readonly Product[] }) => {
	const text = useText();
	const shop = useShop();
	const { say } = text;
	const columns = useMemo(() => [...factColumns(text), ...changeColumns(text, shop)], [text, shop]);
	return (
		<Ui.Panel fullWidth>
			<Ui.DataGrid
				aria-label={say("Products", "المنتجات")}
				columns={columns}
				defaultPageSize={16}
				defaultSort={{ column: "sold", direction: "descending" }}
				labels={gridLabels(text, say("products", "المنتجات"))}
				rowId={({ id }) => id}
				rows={list}
			/>
		</Ui.Panel>
	);
};
