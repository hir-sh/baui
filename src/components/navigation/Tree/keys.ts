import type { KeyboardEvent } from "react";

import { branch, type Row } from "./flatten";

interface Move {
	kind: "focus" | "press" | "toggle";
	row: Row;
}

type Step = (shown: readonly Row[], at: number, open: ReadonlySet<string>) => Move | undefined;

const to = (row: Row | undefined, kind: Move["kind"] = "focus") => (row === undefined ? undefined : { kind, row });

// Right opens a closed item, then moves to its first child.
const inward: Step = (shown, at, open) => {
	const row = shown[at];
	if (row === undefined || !branch(row.item)) {
		return undefined;
	}
	return open.has(row.item.id) ? to(shown[at + 1]) : to(row, "toggle");
};

// Left closes an open item, then moves to its parent.
const outward: Step = (shown, at, open) => {
	const row = shown[at];
	if (row !== undefined && open.has(row.item.id)) {
		return to(row, "toggle");
	}
	return to(shown.find((other) => other.item === row?.parent));
};

const steps: Partial<Record<string, Step>> = {
	ArrowDown: (shown, at) => to(shown[at + 1]),
	ArrowUp: (shown, at) => to(shown[at - 1]),
	Home: (shown) => to(shown[0]),
	End: (shown) => to(shown.at(-1)),
	ArrowRight: inward,
	ArrowLeft: outward,
	Enter: (shown, at) => to(shown[at], "press"),
	" ": (shown, at) => to(shown[at], "press"),
};
const mirrored: Partial<Record<string, string>> = { ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" };

interface Place {
	id: string;
	open: ReadonlySet<string>;
	rows: readonly Row[];
	rtl: boolean;
}

/** What a key does on the item with this id, following the WAI-ARIA tree view pattern. */
export const travel = (key: string, { id, open, rows, rtl }: Place) => {
	const shown = rows.filter((row) => row.shown);
	const step = steps[rtl ? (mirrored[key] ?? key) : key];
	return step?.(
		shown,
		shown.findIndex((row) => row.item.id === id),
		open,
	);
};

/** Typing a character moves to the next shown item whose text starts with it, as in a file manager. */
export const seek = (event: KeyboardEvent<HTMLElement>) => {
	const letter = event.key.toLocaleLowerCase();
	const tree = event.currentTarget.parentElement;
	if (event.key.length !== 1 || tree === null) {
		return;
	}
	const shown = Array.from(tree.querySelectorAll<HTMLElement>(":scope > [role=treeitem]:not([hidden])"));
	const at = shown.indexOf(event.currentTarget);
	const next = [...shown.slice(at + 1), ...shown.slice(0, at)].find((row) =>
		row.textContent.trim().toLocaleLowerCase().startsWith(letter),
	);
	if (next !== undefined) {
		event.preventDefault();
		next.focus();
	}
};
