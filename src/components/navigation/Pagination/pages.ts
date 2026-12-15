/** A page number, or a gap before or after the pages around the current one. */
export type PageItem = number | "gap-before" | "gap-after";

const span = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);

/**
 * Pages to show: the first, the last and `siblings` pages on each side of the current one. A gap stands for two or
 * more hidden pages, so the number of items stays the same on every page.
 */
export const pageItems = (page: number, count: number, siblings: number): PageItem[] => {
	// Short lists come out whole from the general case too, except below four pages.
	if (count <= 3) {
		return span(1, count);
	}
	const start = Math.max(Math.min(page - siblings, count - 2 * siblings - 2), 3);
	const end = Math.min(Math.max(page + siblings, 2 * siblings + 3), count - 2);
	return [1, start > 3 ? "gap-before" : 2, ...span(start, end), end < count - 2 ? "gap-after" : count - 1, count];
};
