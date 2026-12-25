import { useControlled } from "@/hooks/useControlled";

import { leads, type PagerProps, usePager } from "./pager";
import type { LayoutProps } from "./useLayout";
import { type SelectionProps, useSelection } from "./useSelection";
import { type TableProps, useView, type ViewProps } from "./useView";

interface RowProps<Row> {
	/** Stable key of a row. */
	rowId: (row: Row) => string;
	/** Ids of the rows whose detail is open. Omit it to let the grid keep them. */
	expanded?: readonly string[] | undefined;
	/** Rows open at first when expanded is not controlled. */
	defaultExpanded?: readonly string[] | undefined;
	/** Called with the ids of all open rows when people open or close one. */
	onExpandedChange?: ((expanded: string[]) => void) | undefined;
}

export type GridProps<Row> = LayoutProps & PagerProps & RowProps<Row> & SelectionProps & TableProps & ViewProps<Row>;

/** Everything a grid remembers: order, page, columns, picked and open rows. */
export const useGrid = <Row>({
	defaultExpanded = [],
	defaultSelected,
	expanded: givenExpanded,
	labels,
	onExpandedChange,
	onSelectedChange,
	pageHref,
	pageSizes,
	rowId,
	selected,
	...props
}: GridProps<Row>) => {
	const view = useView(props);
	const pager = usePager({ labels, pageHref, pageSizes }, view);
	const [expanded, setExpanded] = useControlled<string[], readonly string[]>(
		givenExpanded,
		() => defaultExpanded,
		onExpandedChange,
	);
	const selection = useSelection(
		{ defaultSelected, onSelectedChange, selected },
		{
			every: props.server ? undefined : () => props.rows.map((row) => rowId(row)),
			more: leads(view),
			page: view.shown.map((row) => rowId(row)),
			total: view.range[2],
		},
	);
	return { opening: { expanded, setExpanded }, pager, selection, view };
};
