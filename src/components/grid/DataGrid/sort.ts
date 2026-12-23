import { supported } from "@/shared/language";
import type { DataGridColumn, DataGridSort } from "@/types/grid";

type Value = number | string | null | undefined;

const blank = (value: Value) =>
	value === undefined || value === null || value === "" || (typeof value === "number" && Number.isNaN(value));

const byValue = (lang: string | undefined) => {
	const { compare } = new Intl.Collator(supported(lang), { numeric: true });
	return (a: Value, b: Value) =>
		typeof a === "number" && typeof b === "number" ? a - b : compare(String(a), String(b));
};

/** Rows in the order of the sorted column. Equal rows keep their order, and rows without a value stay last. */
export const sortRows = <Row>(
	rows: readonly Row[],
	column: DataGridColumn<Row> | undefined,
	direction: DataGridSort["direction"],
	lang: string | undefined,
): readonly Row[] => {
	const sign = direction === "descending" ? -1 : 1;
	const { compare, value } = column ?? {};
	if (compare) {
		return rows.toSorted((a, b) => sign * compare(a, b));
	}
	if (!value) {
		return rows;
	}
	// Read each value once. The comparison runs many times per row.
	const keyed = rows.map((row) => ({ key: value(row), row }));
	const order = byValue(lang);
	const [known, unknown] = [keyed.filter(({ key }) => !blank(key)), keyed.filter(({ key }) => blank(key))];
	return [...known.toSorted((a, b) => sign * order(a.key, b.key)), ...unknown].map(({ row }) => row);
};
