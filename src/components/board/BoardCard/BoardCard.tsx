import { type ReactElement, useId } from "react";

import IconButton from "@/components/actions/IconButton";
import Menu from "@/components/actions/Menu";
import MenuItem from "@/components/actions/MenuItem";
import Icon from "@/components/foundations/Icon";
import { filled } from "@/shared/content";
import type { BoardItem, BoardLabels } from "@/types/board";

interface BoardCardProps {
	/** The line that shows where a dragged card lands. */
	gap: boolean;
	item: BoardItem;
	labels: BoardLabels;
	/** The card is the one people drag. */
	lifted: boolean;
	/** Places it can go to with the menu. */
	moves: readonly { label: string; to: string; index: number }[];
	onMove: ((to: string, index: number) => void) | undefined;
	onSelect: ((id: string) => void) | undefined;
}

const dots = () => (
	<Icon>
		<path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="2.5" />
	</Icon>
);

// The link or button reaches over the whole card. Its own drag would only carry its address.
const titleOf = ({ href, id, title }: BoardItem, onSelect: BoardCardProps["onSelect"]) => {
	if (href !== undefined) {
		return (
			<a draggable={false} href={href}>
				{title}
			</a>
		);
	}
	return onSelect ? (
		<button
			type="button"
			onClick={() => {
				onSelect(id);
			}}
		>
			{title}
		</button>
	) : (
		<span>{title}</span>
	);
};

const menuOf = (
	id: string,
	name: string,
	moves: BoardCardProps["moves"],
	onMove: (to: string, index: number) => void,
) => (
	<>
		<IconButton aria-haspopup="menu" aria-label={name} popoverTarget={id} variant="quiet">
			{dots()}
		</IconButton>
		<Menu aria-label={name} id={id}>
			{moves.map(({ index, label, to }) => (
				<MenuItem
					key={[to, label].join(" ")}
					onClick={() => {
						onMove(to, index);
					}}
				>
					{label}
				</MenuItem>
			))}
		</Menu>
	</>
);

/** One card in a column of a Board. People drag it, or move it with its menu. */
const BoardCard = ({ gap, item, labels, lifted, moves, onMove, onSelect }: BoardCardProps): ReactElement => {
	const menuId = useId();
	const { description, id, media, meta, people, title } = item;
	return (
		<li
			className="baui-board-card"
			data-card={id}
			data-gap={gap || undefined}
			data-lifted={lifted || undefined}
			draggable={onMove !== undefined}
		>
			{filled(media) && <div className="baui-board-media">{media}</div>}
			<div className="baui-board-title">
				{titleOf(item, onSelect)}
				{filled(description) && <span className="baui-board-text">{description}</span>}
			</div>
			{onMove && menuOf(menuId, labels.move(title), moves, onMove)}
			{[meta, people].some(filled) && (
				<div className="baui-board-foot">
					<span>{meta}</span>
					{people}
				</div>
			)}
		</li>
	);
};

export default BoardCard;
