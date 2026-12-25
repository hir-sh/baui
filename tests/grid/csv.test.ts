import { expect, it } from "vitest";

import { createCsv, csvHref } from "@/shared/grid/csv";

interface Item {
	name: string | null | undefined;
	price: number;
}

const columns = [
	{ id: "pick", header: "Pick", rowSelect: true },
	{ id: "name", header: "Name", value: ({ name }: Item) => name },
	{ id: "price", header: "Price", value: ({ price }: Item) => price },
	{ id: "photo", header: "Photo" },
	{ id: "code", header: "Code", csv: ({ price }: Item) => `C${String(price)}`, value: ({ price }: Item) => price },
	{ id: "sum", header: "Sum", csv: false as const, value: ({ price }: Item) => price },
];
const text = (name: Item["name"], options = {}) =>
	createCsv({ columns: columns.slice(1, 2), rows: [{ name, price: 1 }], ...options }).replace("Name\r\n", "");

it("writes the names, then a line for each row, and leaves out columns without a value", () => {
	const rows = [
		{ name: "Lamp", price: 49.5 },
		{ name: null, price: -3 },
		{ name: undefined, price: Number.NaN },
	];
	expect(createCsv({ columns, rows })).toBe("Name,Price,Code\r\nLamp,49.5,C49.5\r\n,-3,C-3\r\n,,CNaN\r\n");
	expect(createCsv({ columns, rows: [] })).toBe("Name,Price,Code\r\n");
});

it("follows the order and the hidden columns of the grid", () => {
	const choice = { columnOrder: ["price", "gone", "name"], hiddenColumns: ["code"] };
	expect(createCsv({ ...choice, columns, rows: [{ name: "Lamp", price: 5 }] })).toBe("Price,Name\r\n5,Lamp\r\n");
});

it("quotes what would end a cell and doubles the quotes inside", () => {
	expect(text("Lamp")).toBe("Lamp\r\n");
	for (const name of ["a,b", "a;b", "a\tb", "a\nb", "a\rb", " a", "a "]) {
		expect(text(name)).toBe(`"${name}"\r\n`);
	}
	expect(text('12" shelf')).toBe('"12"" shelf"\r\n');
	expect(createCsv({ columns: [{ id: "n", header: "Name, town", value: () => 1 }], rows: [0] })).toBe(
		'"Name, town"\r\n1\r\n',
	);
});

it("keeps text that a spreadsheet would run as a formula", () => {
	for (const name of ["=1+1", "+49 30", "-2+3", "@SUM(A1)", "＝1", "a=b"]) {
		expect(text(name)).toBe(name === "a=b" ? "a=b\r\n" : `'${name}\r\n`);
	}
	expect(text(" =1")).toBe("' =1\r\n");
	expect(text("\tx")).toBe('"\'\tx"\r\n');
	expect(text('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"\r\n');
});

it("fits Excel where people write a decimal comma", () => {
	const options = { bom: true, separator: ";" } as const;
	expect(createCsv({ ...options, columns, rows: [{ name: "Tür", price: 1.5 }] })).toBe(
		"\uFEFFName;Price;Code\r\nTür;1,5;C1.5\r\n",
	);
});

it("makes a link that holds the whole file", () => {
	const names = [{ id: "name", header: "Name", value: (name: string) => name }];
	const href = csvHref({ bom: true, columns: names, rows: ["50% & #1", "\uD800"] });
	expect(href).toBe("data:text/csv;charset=utf-8,%EF%BB%BFName%0D%0A50%25%20%26%20%231%0D%0A%EF%BF%BD%0D%0A");
});
