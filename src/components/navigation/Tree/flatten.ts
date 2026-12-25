import type { ReactNode } from "react";

/** One item of a Tree with the items inside it. */
export interface TreeItem {
	/** Unique, stable value reported by onValueChange and onExpandedChange. */
	id: string;
	/** Visible name of the item, such as a category or folder. Keep links and buttons out of it. */
	label: ReactNode;
	/** Decorative icon before the label, such as a folder or a file type. */
	icon?: ReactNode;
	/** Nested items. An item with children opens and closes. */
	children?: readonly TreeItem[];
	/** Keep the item visible but not selectable. It still opens, so its children stay reachable. */
	disabled?: boolean;
}

export interface Row {
	item: TreeItem;
	level: number;
	parent: TreeItem | undefined;
	position: number;
	shown: boolean;
	size: number;
}

export const branch = (item: TreeItem) => (item.children?.length ?? 0) > 0;

interface Place {
	level: number;
	parent: TreeItem | undefined;
	shown: boolean;
}

// One row per item in reading order, so every item is one focusable element in one list. Rows
// under a closed item are not shown.
export const flatten = (
	items: readonly TreeItem[],
	open: ReadonlySet<string>,
	{ level, parent, shown }: Place = { level: 1, parent: undefined, shown: true },
): Row[] =>
	items.flatMap((item, index) => [
		{ item, level, parent, position: index + 1, shown, size: items.length },
		...flatten(item.children ?? [], open, { level: level + 1, parent: item, shown: shown && open.has(item.id) }),
	]);
