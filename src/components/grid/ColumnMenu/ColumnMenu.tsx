import { useLayoutEffect, useState } from "react";

import IconButton from "@/components/actions/IconButton";
import Popover from "@/components/feedback/Popover";
import Checkbox from "@/components/forms/Checkbox";
import { type GridLayout, isFixed } from "@/shared/grid/columns";
import type { DataGridColumn, DataGridColumnLabels } from "@/types/grid";

interface ColumnMenuProps<Row> {
	id: string;
	labels: DataGridColumnLabels;
	layout: Pick<GridLayout<DataGridColumn<Row>>, "all" | "hidden" | "setHidden" | "setOrder">;
}

interface Move {
	/** Whether the column stands at that end already. The button stays then, so the others never shift. */
	end: boolean;
	label: string;
	onMove: (button: HTMLButtonElement) => void;
	toward: "down" | "up";
}

const moveButton = ({ end, label, onMove, toward }: Move) => (
	<IconButton
		aria-disabled={end || undefined}
		aria-label={label}
		variant="quiet"
		onClick={({ currentTarget }) => {
			if (!end) {
				onMove(currentTarget);
			}
		}}
	>
		<span aria-hidden="true" className="baui-chevron" data-toward={toward} />
	</IconButton>
);

interface Named {
	header: string;
	id: string;
}

// Moves a column to another place and keeps the focus on the pressed button, which moves along with its line.
const useMove = (columns: readonly Named[], labels: DataGridColumnLabels, setOrder: (order: string[]) => void) => {
	const [said, setSaid] = useState("");
	const [pressed, setPressed] = useState<HTMLButtonElement>();
	const ids = columns.map(({ id }) => id);
	const order = ids.join();
	useLayoutEffect(() => {
		pressed?.focus();
	}, [order, pressed]);
	const move = ({ header, id }: Named, to: number, button: HTMLButtonElement) => {
		setPressed(button);
		setSaid(labels.moved(header, to + 1, ids.length));
		setOrder(ids.filter((other) => other !== id).toSpliced(to, 0, id));
	};
	return { move, said };
};

/** The list of columns behind the button in a grid's header. People hide a column and move it earlier or later. */
const ColumnMenu = <Row,>({ id, labels, layout }: ColumnMenuProps<Row>) => {
	const { all, hidden, setHidden, setOrder } = layout;
	const columns = all.filter((column) => !isFixed(column));
	const { move, said } = useMove(columns, labels, setOrder);
	const shown = columns.filter((column) => !hidden.includes(column.id)).length;
	return (
		<Popover aria-label={labels.button} className="baui-column-menu" id={id}>
			<ul>
				{columns.map((entry, at) => {
					const { header, hideable = false, id: column } = entry;
					const checked = !hidden.includes(column);
					return (
						<li key={column}>
							<Checkbox
								checked={checked}
								// The last column stays, or nothing would be left of the table.
								disabled={!hideable || (checked && shown === 1)}
								label={header}
								onChange={() => {
									setHidden(
										checked ? [...hidden, column] : hidden.filter((other) => other !== column),
									);
								}}
							/>
							<span>
								{moveButton({
									end: at === 0,
									label: labels.earlier(header),
									onMove: (button) => {
										move(entry, at - 1, button);
									},
									toward: "up",
								})}
								{moveButton({
									end: at === columns.length - 1,
									label: labels.later(header),
									onMove: (button) => {
										move(entry, at + 1, button);
									},
									toward: "down",
								})}
							</span>
						</li>
					);
				})}
			</ul>
			<p aria-live="polite" className="baui-sr">
				{said}
			</p>
		</Popover>
	);
};

export default ColumnMenu;
