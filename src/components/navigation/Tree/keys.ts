import type { KeyboardEvent } from "react";

import { seek } from "@/shared/rove";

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

/** Typing a letter moves to the next shown item that starts with it. */
export const jump = (event: KeyboardEvent<HTMLElement>) => {
	const tree = event.currentTarget.parentElement;
	const shown = [...new Set(tree?.querySelectorAll<HTMLElement>(":scope > [role=treeitem]:not([hidden])"))];
	const next = seek(
		event,
		shown.map((row) => row.textContent),
		shown.indexOf(event.currentTarget),
	);
	if (next !== undefined) {
		event.preventDefault();
		shown[next]?.focus();
	}
};
