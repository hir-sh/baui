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

interface Range {
	count?: number | undefined;
	hasNext?: boolean | undefined;
	page: number;
	siblings?: number | undefined;
}

/** Without a count only the current page is certain. A page outside the range shows as the nearest one. */
export const reach = ({ count, hasNext = false, page, siblings = 1 }: Range) => {
	if (count === undefined) {
		const current = Math.max(page, 1);
		return { items: [current], last: hasNext ? current + 1 : current, page: current };
	}
	const current = Math.max(Math.min(page, count), 1);
	return { items: pageItems(current, count, siblings), last: count, page: current };
};

/** What an item does in a narrow pager: a "page" gives way to a "gap", and an "edge" leaves last. The current page stays. */
export type Fold = "edge" | "gap" | "page";

export const foldOf = (item: number, page: number, count: number): Fold | undefined => {
	if (item === page) {
		return undefined;
	}
	return item === 1 || item === count ? "edge" : "page";
};

const folds = (side: PageItem[]) => side.length > 1 && side.every((item) => typeof item === "number");

/** Adds a gap for narrow pagers on each side of the current page that has pages to fold and no gap yet. */
export const foldable = (items: PageItem[], page: number): (PageItem | "fold-after" | "fold-before")[] => {
	const at = items.indexOf(page);
	// An empty result set has no current page.
	if (at < 0) {
		return items;
	}
	const [before, after] = [items.slice(0, at), items.slice(at + 1)];
	return [
		...before,
		...(folds(before) ? (["fold-before"] as const) : []),
		page,
		...(folds(after) ? (["fold-after"] as const) : []),
		...after,
	];
};

/** Marks the gaps that only a narrow pager shows. */
export const gapFold = (item: string): Fold | undefined => (item.startsWith("fold") ? "gap" : undefined);
