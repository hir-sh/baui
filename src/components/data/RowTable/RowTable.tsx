import { type ComponentProps, useRef } from "react";

import RecordTable from "@/components/data/RecordTable";
import { chain } from "@/shared/events";

import { hasClosed, openPanels, pressRow } from "./press";
import { reveal } from "./reveal";

type RowTableProps = ComponentProps<typeof RecordTable> & {
	/** Whether a press in a row reaches the link or button that names it. */
	pressableRows?: boolean | undefined;
};

/**
 * The table inside DataTable: the fill of its rows, the selected ones, their details, the totals and the press on a row. It
 * also scrolls a control in the header into view in full when the keyboard reaches it.
 */
const RowTable = ({ onClick, onFocus, onPointerDownCapture, pressableRows = false, ...props }: RowTableProps) => {
	const panelsRef = useRef<HTMLElement[]>([]);
	return (
		<RecordTable
			{...props}
			data-pressable={pressableRows || undefined}
			onClick={(event) => {
				const closed = hasClosed(panelsRef.current);
				panelsRef.current = [];
				onClick?.(event);
				if (pressableRows && !closed) {
					pressRow(event);
				}
			}}
			onFocus={chain(reveal, onFocus)}
			onPointerDownCapture={(event) => {
				onPointerDownCapture?.(event);
				if (pressableRows) {
					panelsRef.current = openPanels(event);
				}
			}}
		/>
	);
};

export default RowTable;
