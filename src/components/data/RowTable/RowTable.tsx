import { type ComponentProps, useRef } from "react";

import RecordTable from "@/components/data/RecordTable";
import { chain } from "@/shared/events";

import { closesPopover, pressRow } from "./press";
import { reveal } from "./reveal";

type RowTableProps = ComponentProps<typeof RecordTable> & {
	/** Whether a press in a row reaches the link or button that names it. */
	pressableRows?: boolean | undefined;
};

/** The table inside DataTable: the fill of its rows, the selected ones, their details, the totals and the press on a row. */
const RowTable = ({ onClick, onFocus, onPointerDownCapture, pressableRows = false, ...props }: RowTableProps) => {
	const closingRef = useRef(false);
	return (
		<RecordTable
			{...props}
			data-pressable={pressableRows || undefined}
			onClick={(event) => {
				onClick?.(event);
				if (pressableRows && !closingRef.current) {
					pressRow(event);
				}
			}}
			onFocus={chain(reveal, onFocus)}
			onPointerDownCapture={(event) => {
				onPointerDownCapture?.(event);
				closingRef.current = pressableRows && closesPopover(event);
			}}
		/>
	);
};

export default RowTable;
