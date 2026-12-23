interface Paging {
	page: number;
	pageSize: number | undefined;
	/** Rows on all pages. Missing while a server does not know it. */
	total: number | undefined;
}

/** Number of pages, at least 1. Missing with an unknown total. */
export const pageCount = ({ pageSize, total }: Omit<Paging, "page">) => {
	if (pageSize === undefined) {
		return 1;
	}
	return total === undefined ? undefined : Math.max(Math.ceil(total / pageSize), 1);
};

/** The page to show: the asked one, or the last that exists after rows were removed or filtered out. */
export const visiblePage = ({ page, ...paging }: Paging) => Math.max(Math.min(page, pageCount(paging) ?? page), 1);

/** The rows of one page, or every row without a page size. */
export const pageRows = <Row>(rows: readonly Row[], page: number, pageSize: number | undefined) =>
	pageSize === undefined ? rows : rows.slice((page - 1) * pageSize, page * pageSize);

/** Position of the first and last shown row among all rows, counted from 1. Both are 0 without rows. */
export const shownRange = (page: number, pageSize: number | undefined, shown: number) => {
	const before = (page - 1) * (pageSize ?? 0);
	return shown === 0 ? ([0, 0] as const) : ([before + 1, before + shown] as const);
};
