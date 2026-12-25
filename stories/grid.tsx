import { type ComponentProps, useMemo, useRef, useState } from "react";

import * as Ui from "../src";
import { columnLabels } from "./shop/gridLabels";
import { arabic as arabicText, english as englishText } from "./shop/text";

type GridProps = ComponentProps<typeof Ui.DataGrid>;

// Item number, category, price, units in stock and days since the last delivery.
export const items = [
	[301, "bags", 49, 38, 5],
	[302, "bags", 89, 12, 3],
	[303, "bags", 29, 0, 21],
	[304, "sound", 449, 4, 2],
	[305, "sound", 199, 27, 10],
	[306, "sound", 99, 9, 7],
	[307, "fashion", 119, 52, 1],
	[308, "fashion", 65, 41, 13],
	[309, "fashion", 279, 3, 4],
] as const;
type Item = (typeof items)[number];
// The shop has no products for the home yet.
const categories = ["bags", "sound", "fashion", "home"] as const;
type Category = (typeof categories)[number];

const english = {
	text: englishText,
	names: ["City tote", "Travel bag", "Mini tote", "Headphones", "Earbuds", "Speaker", "Sneakers", "Glasses", "Watch"],
	categories: { bags: "Bags", sound: "Sound", fashion: "Fashion", home: "Home" },
	columns: {
		id: "Item",
		name: "Product",
		category: "Category",
		date: "Delivered",
		stock: "In stock",
		price: "Price",
	},
	all: "All categories",
	clear: "Show all products",
	filters: "Product filters",
	none: "No products in this category",
	total: "Total, all pages",
	extras: {
		all: (total: string) => `Pick all ${total}`,
		clear: "Clear",
		count: (count: string) => `Products picked: ${count}`,
		detail: (name: string) => `Stock of ${name}`,
		order: "Order more",
		page: "Pick every product on this page",
		row: (name: string) => `Pick ${name}`,
		worth: (money: string) => `The stock is worth ${money}.`,
	},
};
type Copy = typeof english;

const arabic: Copy = {
	text: arabicText,
	names: [
		"حقيبة يد",
		"حقيبة سفر",
		"حقيبة صغيرة",
		"سماعة رأس",
		"سماعة أذن",
		"مكبر صوت",
		"حذاء رياضي",
		"نظارة",
		"ساعة",
	],
	categories: { bags: "الحقائب", sound: "الصوتيات", fashion: "الأزياء", home: "المنزل" },
	columns: {
		id: "الرقم",
		name: "المنتج",
		category: "الفئة",
		date: "آخر توريد",
		stock: "الكمية المتوفرة",
		price: "السعر",
	},
	all: "كل الفئات",
	clear: "عرض كل المنتجات",
	filters: "تصفية المنتجات",
	none: "لا منتجات في هذه الفئة",
	total: "إجمالي كل الصفحات",
	extras: {
		all: (total) => `تحديد الكل (${total})`,
		clear: "مسح",
		count: (count) => `المنتجات المحددة: ${count}`,
		detail: (name) => `مخزون ${name}`,
		order: "طلب المزيد",
		page: "تحديد كل منتجات الصفحة",
		row: (name) => `تحديد ${name}`,
		worth: (money) => `قيمة المخزون ${money}.`,
	},
};
const copyOf = (lang: string | undefined) => (lang === "ar" ? arabic : english);

/** The columns as a Storybook control can hold them: which ones show, in which order and under which name. */
export const columnNames = (lang?: "ar") =>
	Object.entries(copyOf(lang).columns).map(([id, header]) => ({ id, header }));

const columnsOf = ({ categories: names, columns, names: products, text: f, total }: Copy) => {
	const list: Ui.DataGridColumn<Item>[] = [
		{
			id: "id",
			header: columns.id,
			slot: "id",
			value: ([id]) => `#${f.code(id)}`,
		},
		{
			id: "name",
			header: columns.name,
			footer: total,
			rowHeader: true,
			slot: "primary",
			sortable: true,
			value: ([id]) => products[id - 301],
		},
		{ id: "category", header: columns.category, slot: "secondary", value: ([, category]) => names[category] },
		{
			id: "date",
			header: columns.date,
			slot: "date",
			value: ([, , , , days]) => f.day(-days),
		},
		{
			id: "stock",
			header: columns.stock,
			align: "end",
			cell: ([, , , stock]) => f.count(stock),
			footer: (rows) => f.count(rows.reduce((sum, [, , , stock]) => sum + stock, 0)),
			slot: "field",
			sortable: true,
			value: ([, , , stock]) => stock,
		},
		{
			id: "price",
			header: columns.price,
			cell: ([, , price]) => f.money(price),
			firstDirection: "descending",
			slot: "amount",
			sortable: true,
			value: ([, , price]) => price,
		},
	];
	return list;
};

/** Products in English or Arabic. The story picks the columns and the rows, and this adds what each column shows. */
export const Products = ({ columns: picked, rows, ...props }: GridProps) => {
	const columns = useMemo(() => {
		const known = columnsOf(copyOf(props.lang));
		return picked.flatMap((column) => {
			const own = known.find(({ id }) => id === column.id);
			return own ? [{ hideable: column.id !== "name", ...own, ...column }] : [];
		});
	}, [picked, props.lang]);
	const shown = useMemo(() => items.filter((item) => rows.includes(item)), [rows]);
	return <Ui.DataGrid {...props} columns={columns} rows={shown} />;
};

/** The app filters the rows. The grid moves to the last page that still exists. */
export const FilteredProducts = (props: GridProps) => {
	const copy = copyOf(props.lang);
	const selectRef = useRef<HTMLSelectElement>(null);
	const [picked, setPicked] = useState<Category>();
	const clear = () => {
		setPicked(undefined);
		selectRef.current?.focus();
	};
	return (
		<Ui.Stack gap="md">
			<Ui.FilterBar aria-label={copy.filters}>
				<Ui.Select
					ref={selectRef}
					aria-label={copy.columns.category}
					value={picked ?? ""}
					onChange={({ currentTarget }) => {
						setPicked(categories.find((category) => category === currentTarget.value));
					}}
				>
					<option value="">{copy.all}</option>
					{categories.map((category) => (
						<option key={category} value={category}>
							{copy.categories[category]}
						</option>
					))}
				</Ui.Select>
			</Ui.FilterBar>
			<Products
				{...props}
				empty={
					<Ui.EmptyState>
						<Ui.Heading level={3}>{copy.none}</Ui.Heading>
						<Ui.Button variant="secondary" onClick={clear}>
							{copy.clear}
						</Ui.Button>
					</Ui.EmptyState>
				}
				rows={items.filter(([, category]) => picked === undefined || category === picked)}
			/>
		</Ui.Stack>
	);
};

const itemOf = (row: unknown) => items.find((item) => item === row);

/** What turns on the column menu, the widths, the details and the checkboxes. */
export const extrasOf = (lang?: "ar") => {
	const { extras, names, text } = copyOf(lang);
	const { count, money } = text;
	return {
		actions: (_: readonly string[] | "all", clear: () => void) => (
			<Ui.Button onClick={clear}>{extras.order}</Ui.Button>
		),
		detail: (row: unknown) => {
			const [, , price = 0, stock = 0] = itemOf(row) ?? [];
			return <Ui.Text>{extras.worth(money(price * stock))}</Ui.Text>;
		},
		labels: {
			...columnLabels(text),
			detail: extras.detail,
			selection: {
				...extras,
				all: (total = items.length) => extras.all(count(total)),
				count: (picked = items.length) => extras.count(count(picked)),
			},
		},
		rowName: (row: unknown) => {
			const [id = 301] = itemOf(row) ?? [];
			return `#${text.code(id)} ${String(names[id - 301])}`;
		},
	};
};
