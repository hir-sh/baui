import { type ColumnChoice, type Placed, shownColumns } from "./columns";

type Value = number | string | null | undefined;

/** A column of a CSV file. The columns of a DataGrid fit as they are. */
export interface CsvColumn<Row> extends Placed {
	/** Text of the first line. */
	header: string;
	/** What the cell holds. */
	value?: ((row: Row) => Value) | undefined;
	/** What the file holds when that differs from value. Pass false to leave the column out. */
	csv?: ((row: Row) => Value) | false | undefined;
}

/** What goes into a CSV file and how a spreadsheet reads it. Pass the same columnOrder and hiddenColumns as to the DataGrid, and the file has the columns of the table. */
export interface CsvOptions<Row> extends ColumnChoice {
	/** Columns of the DataGrid. Each writes its csv, or else its value. One with neither, such as a checkbox, stays out. */
	columns: readonly CsvColumn<Row>[];
	/** Records to write, one per line and in this order. The grid sorts only what it shows. */
	rows: readonly Row[];
	/** Character between two cells, a comma by default. Excel expects ";" where people write 1,5 instead of 1.5. Numbers then get a decimal comma too. Use the one that the spreadsheet expects: with another, it splits a text at its own separators, and the rest of a text may then run as a formula. */
	separator?: "," | ";" | "\t" | undefined;
	/** Start with a byte order mark. Excel needs it to read letters such as é, ü or Arabic. */
	bom?: boolean | undefined;
}

// A spreadsheet runs text that starts like this as a formula, also after a space and in full-width letters.
const formula = /^\s*[=+\-@＝＋－＠]|^[\t\r\n]/u;
// Quotes also keep a line break or a space at an end inside its cell.
const special = /[",;\t\r\n]|^\s|\s$/u;

const quote = (text: string) => {
	const safe = formula.test(text) ? `'${text}` : text;
	return special.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

const cell = (value: Value, separator: string) => {
	if (typeof value !== "number") {
		return quote(value ?? "");
	}
	const digits = Number.isFinite(value) ? String(value) : "";
	return separator === ";" ? digits.replace(".", ",") : digits;
};

/**
 * The rows as CSV text for a spreadsheet, with the column names in the first line. Text that a spreadsheet would run as a
 * formula gets an apostrophe before it.
 */
export const createCsv = <Row>({ bom = false, columns, rows, separator = ",", ...choice }: CsvOptions<Row>) => {
	const written = shownColumns(columns, choice).flatMap(({ csv, header, value }) => {
		const read = csv ?? value;
		return read === undefined || read === false ? [] : [{ header, read }];
	});
	const lines = [
		written.map(({ header }) => quote(header)),
		...rows.map((row) => written.map(({ read }) => cell(read(row), separator))),
	];
	return `${bom ? "\uFEFF" : ""}${lines.map((line) => `${line.join(separator)}\r\n`).join("")}`;
};

/**
 * URL of a CSV file for a link that saves it, such as <Link download="orders.csv" href={csvHref({ columns, rows })}>. It
 * takes the options of createCsv and works without scripts. For many thousand rows, let a server send the file.
 */
export const csvHref = <Row>(options: CsvOptions<Row>) =>
	`data:text/csv;charset=utf-8,${encodeURIComponent(createCsv(options).toWellFormed())}`;
