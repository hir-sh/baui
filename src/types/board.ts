import type { ReactNode } from "react";

import type { ToneName } from "@/shared/tones";

/** One card of a Board. */
export interface BoardItem {
	id: string;
	/** What it is about. It names the card, so keep it short. */
	title: string;
	/** Page of the card. Without it a press calls onSelect of the board. */
	href?: string;
	/** A line below the title, such as the customer. */
	description?: ReactNode;
	/** Above the title: Badges, or a Picture. */
	media?: ReactNode;
	/** At the start of the last line: the day it is due, a count. */
	meta?: ReactNode;
	/** At the end of the last line, such as an AvatarGroup. */
	people?: ReactNode;
}

/** Where a card goes. */
export interface BoardMove {
	id: string;
	/** The column it comes from. */
	from: string;
	/** The column it goes to, which can be the same one. */
	to: string;
	/** Its place among the other cards there, from 0. */
	index: number;
}

/** Every text a Board adds, in the language of the page. */
export interface BoardLabels {
	/** Name of the menu on a card, such as "Move Garden fair". */
	move: (title: string) => string;
	/** An action of that menu, such as "Move to Done". */
	moveTo: (column: string) => string;
	moveUp: string;
	moveDown: string;
	/** What screen readers hear afterwards, such as "Garden fair is now 2 of 5 in Done". */
	moved: (title: string, column: string, position: number, count: number) => string;
}

/** One column of a Board. */
export interface BoardColumn {
	id: string;
	/** Its name, such as "In progress". */
	title: string;
	/** Color of the dot before the name. */
	tone?: ToneName;
	/** The cards from top to bottom. */
	items: readonly BoardItem[];
	/** What stands in it without cards, such as "Nothing waits for review". */
	empty?: ReactNode;
}
