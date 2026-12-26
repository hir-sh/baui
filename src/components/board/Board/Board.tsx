import { type ComponentPropsWithRef, type ReactElement, useEffect, useRef, useState } from "react";

import BoardLane, { type Drag } from "@/components/board/BoardLane";
import type { QuickAddLabels } from "@/components/board/QuickAdd";
import { classes } from "@/shared/classes";
import type { BoardColumn, BoardLabels, BoardMove } from "@/types/board";

type BoardProps = Omit<ComponentPropsWithRef<"section">, "children" | "onSelect"> & {
	/** Names the board, such as "Orders by state". */
	"aria-label": string;
	/** The columns from start to end, with their cards. */
	columns: readonly BoardColumn[];
	/** Translated names and texts. Give add together with onAdd. */
	labels: BoardLabels & { add?: QuickAddLabels };
	/** Level of the names of the columns, one below the heading above the board. Default 2. */
	headingLevel?: 2 | 3 | 4;
	/** Runs when people drag a card or move it with its menu. Change columns in it. Without it the cards stay where they are. */
	onMove?: ((move: BoardMove) => void) | undefined;
	/** Runs when people press a card without an href, such as to open it in a Drawer. */
	onSelect?: ((id: string) => void) | undefined;
	/** Runs with the title of a new card. It shows a button below each column. */
	onAdd?: ((column: string, title: string) => void) | undefined;
};

/** Where a card is, and how screen readers hear it. */
const spotOf = (id: string | undefined, columns: readonly BoardColumn[], labels: BoardLabels) =>
	columns
		.flatMap((column) =>
			column.items.map((item, index) => ({
				column: column.id,
				id: item.id,
				place: [column.id, index].join(" "),
				text: labels.moved(item.title, column.title, index + 1, column.items.length),
			})),
		)
		.find((spot) => spot.id === id);

/**
 * Tells where a card is once the app has moved it to the column people chose, right away or after saving. An app that
 * keeps the card in its place says nothing.
 */
const useSpoken = (columns: readonly BoardColumn[], labels: BoardLabels) => {
	const [left, setLeft] = useState<{ id: string; place: string | undefined; to: string }>();
	const [message, setMessage] = useState("");
	const now = spotOf(left?.id, columns, labels);
	if (now && now.column === left?.to && now.place !== left.place) {
		setLeft(undefined);
		setMessage(now.text);
	}
	const leave = ({ id, to }: BoardMove) => {
		setLeft({ id, place: spotOf(id, columns, labels)?.place, to });
	};
	return [message, leave] as const;
};

const useDrag = () => {
	const [drag, setDrag] = useState<Drag>();
	const frameRef = useRef(0);
	const dragTo = (next: Drag | undefined) => {
		cancelAnimationFrame(frameRef.current);
		if (drag === undefined && next) {
			// The browser takes its picture of the card first. The empty place comes after that.
			frameRef.current = requestAnimationFrame(() => {
				setDrag(next);
			});
		} else {
			setDrag(next);
		}
	};
	return [drag, dragTo] as const;
};

/**
 * Work in columns by its state. People drag cards, or move them with the menu on each card, which the keyboard and
 * touch reach as well. On a phone the columns stand side by side and people swipe.
 *
 * @use Work that passes through three to six states, such as tasks, orders or applicants, where people move it by hand.
 * @instead DataGrid to search, sort and compare many entries.
 * @instead EventCalendar when the day matters more than the state.
 * @tip Keep the columns in your state and set them with `moveCard(columns, move)` in `onMove`.
 * @tip Show what helps to choose the next card: who has it and when it is due. The rest belongs on its page.
 * @tip Keep finished cards for a week or so, and move older ones to a list.
 * @avoid More than about twenty cards in a column. Nobody scrolls that far.
 */
const Board = ({
	className,
	columns,
	headingLevel = 2,
	labels,
	onAdd,
	onMove,
	onSelect,
	tabIndex = 0,
	...props
}: BoardProps): ReactElement => {
	const [drag, dragTo] = useDrag();
	const [message, leave] = useSpoken(columns, labels);
	const lanesRef = useRef<HTMLDivElement>(null);
	const movedRef = useRef<string>(undefined);
	// A card that changed its column is a new element, so the focus follows it there when it got lost.
	useEffect(() => {
		const id = movedRef.current;
		movedRef.current = undefined;
		if (id !== undefined && document.activeElement === document.body) {
			lanesRef.current?.querySelectorAll<HTMLElement>("[popovertarget]").forEach((button) => {
				if (button.parentElement?.dataset["card"] === id) {
					button.focus();
				}
			});
		}
	}, [columns]);
	const move =
		onMove &&
		((next: BoardMove) => {
			movedRef.current = next.id;
			leave(next);
			onMove(next);
		});
	return (
		<section {...props} className={classes("baui-board", className)} tabIndex={tabIndex}>
			<div ref={lanesRef}>
				{columns.map((column) => (
					<BoardLane
						key={column.id}
						addLabels={labels.add}
						column={column}
						columns={columns}
						drag={drag}
						headingLevel={headingLevel}
						labels={labels}
						onAdd={onAdd}
						onDrag={dragTo}
						onMove={move}
						onSelect={onSelect}
					/>
				))}
			</div>
			<span aria-live="polite" className="baui-sr">
				{message}
			</span>
		</section>
	);
};

export default Board;
