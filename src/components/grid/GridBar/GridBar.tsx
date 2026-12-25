import { type ReactNode, type RefObject, useLayoutEffect, useRef } from "react";

import Button from "@/components/actions/Button";
import ActionBar from "@/components/layout/ActionBar";
import type { DataGridSelectionLabels } from "@/types/grid";

interface GridBarProps {
	/** What people do with the picked rows. */
	children: ReactNode;
	labels: DataGridSelectionLabels;
	/** Turns true when the bar leaves with the button that had the focus. */
	lostRef: RefObject<boolean>;
	/** Runs when people drop their choice. */
	onClear: () => void;
	/** Set while the rows of other pages can join the choice. */
	onPickAll: (() => void) | undefined;
	/** Number of picked rows in words. */
	text: string;
	/** Number of all rows, if known. */
	total: number | undefined;
}

const group = { role: "group" };

/** The bar with actions while rows of a grid are picked. It floats at the end of the screen. */
const GridBar = ({ children, labels, lostRef, onClear, onPickAll, text, total }: GridBarProps) => {
	const barRef = useRef<HTMLDivElement>(null);
	const clearRef = useRef<HTMLButtonElement>(null);
	useLayoutEffect(() => {
		const bar = barRef.current;
		return () => {
			lostRef.current = bar?.matches(":focus-within") === true;
		};
	}, [lostRef]);
	return (
		<ActionBar {...group} ref={barRef} aria-label={text} className="baui-grid-bar">
			<p>
				<span aria-hidden="true">{text}</span>
				{onPickAll && (
					<Button
						variant="quiet"
						onClick={() => {
							// This button leaves, so its focus moves on.
							clearRef.current?.focus();
							onPickAll();
						}}
					>
						{labels.all(total)}
					</Button>
				)}
				<Button ref={clearRef} variant="quiet" onClick={onClear}>
					{labels.clear}
				</Button>
			</p>
			{children}
		</ActionBar>
	);
};

export default GridBar;
