import { useState } from "react";

import type { DataGridLabels } from "@/types/grid";

import type { View } from "./useView";

export interface PagerProps {
	/** Translated visible text and accessible names. */
	labels: DataGridLabels;
	/** URL of a page, so paging works without scripts. */
	pageHref?: ((page: number) => string) | undefined;
	/** Choices for the page size picker. It also needs labels.pageSize. */
	pageSizes?: readonly number[] | undefined;
}

type Paged = Omit<View<unknown>, "changeSort" | "layout" | "range" | "shown" | "sort" | "table">;

const sizing = ({ labels, pageSizes }: PagerProps, { changePageSize, pageSize }: Paged) =>
	pageSize !== undefined &&
	pageSizes !== undefined &&
	labels.pageSize !== undefined &&
	changePageSize !== undefined && {
		onPageSizeChange: changePageSize,
		pageSize,
		pageSizeLabel: labels.pageSize,
		pageSizes,
	};

/** Whether there are rows on other pages. Without a count, page 1 is the only page unless another one follows. An empty page needs a way to the others. */
export const leads = ({ count, elsewhere, hasNext, page }: Pick<Paged, "count" | "elsewhere" | "hasNext" | "page">) =>
	elsewhere || (count === undefined ? page > 1 || hasNext : count > 1);

const copy = ({ labels }: PagerProps) => ({
	"aria-label": labels.pages,
	nextLabel: labels.next,
	previousLabel: labels.previous,
	...(labels.number && { formatNumber: labels.number }),
	...(labels.page && { pageLabel: labels.page }),
});

// A server may drop its total while it loads. The pages stay until then, so the pressed button keeps its focus.
const useSteady = (needed: boolean, busy: boolean) => {
	const [shown, setShown] = useState(needed);
	const stays = needed || (busy && shown);
	if (stays !== shown) {
		setShown(stays);
	}
	return stays;
};

/** Props of the Pagination below the table, or nothing while one page holds every row. The picker stays, so people can go back to shorter pages. */
export const usePager = (props: PagerProps, view: Paged) => {
	const { count, hasNext, page, showPage } = view;
	const picker = sizing(props, view);
	if (!useSteady(picker !== false || leads(view), view.busy)) {
		return undefined;
	}
	return {
		...copy(props),
		page,
		...(count === undefined ? { hasNext } : { count }),
		...(props.pageHref && { href: props.pageHref }),
		...(showPage && { onPageChange: showPage }),
		...(picker !== false && picker),
	};
};
