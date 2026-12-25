import type * as Ui from "../../src";
import type { Texts } from "./text";

export const gridLabels = ({ count, say }: Texts, name: string): Ui.DataGridLabels => ({
	pages: say(`Pages of ${name}`, `صفحات ${name}`),
	previous: say("Previous page", "الصفحة السابقة"),
	next: say("Next page", "الصفحة التالية"),
	number: count,
	page: (page) => say(`Page ${count(page)}`, `الصفحة ${count(page)}`),
	pageSize: say("Rows per page", "صفوف في الصفحة"),
	range: (first, last, total) =>
		say(
			`${count(first)} to ${count(last)} of ${count(total ?? last)}`,
			`${count(first)} إلى ${count(last)} من ${count(total ?? last)}`,
		),
});

/** Text of the column menu and of the lines that set the widths. */
export const columnLabels = ({ count, say }: Texts): Pick<Ui.DataGridLabels, "columns" | "resize"> => ({
	columns: {
		button: say("Columns", "الأعمدة"),
		earlier: (column) => say(`Move ${column} earlier`, `تقديم ${column}`),
		later: (column) => say(`Move ${column} later`, `تأخير ${column}`),
		moved: (column, place, total) =>
			say(
				`${column} is now ${count(place)} of ${count(total)}`,
				`${column} الآن ${count(place)} من ${count(total)}`,
			),
	},
	resize: (column) => say(`Width of ${column}`, `عرض ${column}`),
});
