import { type DragEvent, type ReactElement, useId } from "react";

import BoardCard from "@/components/board/BoardCard";
import QuickAdd, { type QuickAddLabels } from "@/components/board/QuickAdd";
import { filled } from "@/shared/content";
import type { BoardColumn, BoardLabels, BoardMove } from "@/types/board";

/** The card people drag and where it would land. */
export interface Drag {
	id: string;
	from: string;
	/** The column under the pointer and the place there. */
	to?: { column: string; index: number };
}

const tags = { 2: "h2", 3: "h3", 4: "h4" } as const;

interface BoardLaneProps {
	addLabels: QuickAddLabels | undefined;
	column: BoardColumn;
	columns: readonly BoardColumn[];
	drag: Drag | undefined;
	headingLevel: keyof typeof tags;
	labels: BoardLabels;
	onAdd: ((column: string, title: string) => void) | undefined;
	onDrag: (drag: Drag | undefined) => void;
	onMove: ((move: BoardMove) => void) | undefined;
	onSelect: ((id: string) => void) | undefined;
}

/** Where a card lands: after all the others whose middle lies above the pointer. */
const placeOf = ({ clientY, currentTarget }: DragEvent<HTMLElement>, id: string) =>
	[...currentTarget.querySelectorAll<HTMLElement>("[data-card]")].filter((card) => {
		const { height, top } = card.getBoundingClientRect();
		return card.dataset["card"] !== id && top + height / 2 < clientY;
	}).length;

const movesOf = ({ id, items }: BoardColumn, place: number, columns: readonly BoardColumn[], labels: BoardLabels) => [
	...columns
		.filter((other) => other.id !== id)
		.map((other) => ({ index: other.items.length, label: labels.moveTo(other.title), to: other.id })),
	...(place > 0 ? [{ index: place - 1, label: labels.moveUp, to: id }] : []),
	...(place < items.length - 1 ? [{ index: place + 1, label: labels.moveDown, to: id }] : []),
];

// The cards of this column that people pick up.
const lifting = ({ column: { id, items }, onDrag, onMove }: BoardLaneProps) =>
	onMove && {
		onDragEnd: () => {
			onDrag(undefined);
		},
		onDragStart: ({ currentTarget, dataTransfer, nativeEvent }: DragEvent<HTMLElement>) => {
			const path = nativeEvent.composedPath();
			const card = [...currentTarget.querySelectorAll<HTMLElement>("[data-card]")].find((one) =>
				path.includes(one),
			);
			const item = items.find((one) => one.id === card?.dataset["card"]);
			if (item) {
				dataTransfer.effectAllowed = "move";
				dataTransfer.setData("text/plain", item.title);
				onDrag({ from: id, id: item.id });
			}
		},
	};

// A card of this board lands here. Anything else that people drag over the page does not.
const landing = ({ column: { id, items }, drag, onDrag, onMove }: BoardLaneProps) =>
	drag && {
		// Going from one card of the column to the next leaves it for neither.
		onDragLeave: ({ currentTarget, relatedTarget }: DragEvent<HTMLElement>) => {
			if (!(relatedTarget instanceof Node && currentTarget.contains(relatedTarget))) {
				onDrag({ from: drag.from, id: drag.id });
			}
		},
		onDragOver: (event: DragEvent<HTMLElement>) => {
			event.preventDefault();
			onDrag({ ...drag, to: { column: id, index: placeOf(event, drag.id) } });
		},
		onDrop: (event: DragEvent<HTMLElement>) => {
			event.preventDefault();
			onDrag(undefined);
			const index = placeOf(event, drag.id);
			// Back in its old place nothing moved.
			if (items[index]?.id !== drag.id) {
				onMove?.({ from: drag.from, id: drag.id, index, to: id });
			}
		},
	};

// The line stands before the card that would follow. After the last one the list itself shows it.
const nextOf = ({ column: { id, items }, drag }: BoardLaneProps) =>
	drag?.to?.column === id ? (items.filter((item) => item.id !== drag.id)[drag.to.index] ?? "end") : undefined;

const cardsOf = (
	{ column, columns, drag, labels, onMove, onSelect }: BoardLaneProps,
	next: ReturnType<typeof nextOf>,
) => {
	const { id, items } = column;
	return items.map((item, place) => (
		<BoardCard
			key={item.id}
			gap={next === item}
			item={item}
			labels={labels}
			lifted={drag?.id === item.id}
			moves={movesOf(column, place, columns, labels)}
			onMove={
				onMove &&
				((to, index) => {
					onMove({ from: id, id: item.id, index, to });
				})
			}
			onSelect={onSelect}
		/>
	));
};

/** One column of a Board, with its name, its cards and a field for new ones. */
const BoardLane = (props: BoardLaneProps): ReactElement => {
	const titleId = useId();
	const { addLabels, column, headingLevel, onAdd } = props;
	const { empty, id, items, title, tone } = column;
	const Heading = tags[headingLevel];
	const next = nextOf(props);
	return (
		<section
			aria-labelledby={titleId}
			className="baui-board-lane"
			data-target={next !== undefined || undefined}
			{...lifting(props)}
			{...landing(props)}
		>
			<Heading data-tone={tone} id={titleId}>
				{title} <span>{items.length}</span>
			</Heading>
			<ul data-gap={next === "end" || undefined}>{cardsOf(props, next)}</ul>
			{items.length === 0 && filled(empty) && <p>{empty}</p>}
			{onAdd && addLabels && (
				<QuickAdd
					labels={addLabels}
					onAdd={(text) => {
						onAdd(id, text);
					}}
				/>
			)}
		</section>
	);
};

export default BoardLane;
