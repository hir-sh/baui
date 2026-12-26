import type { MouseEvent } from "react";

interface Rules {
	length: number;
	letters: boolean;
}

const clean = (text: string, letters: boolean) =>
	letters ? text.toUpperCase().replace(/[^\p{L}\p{N}]/gu, "") : text.replace(/\D/gu, "");

/** Keeps what belongs to the code. A character typed into a full field takes the place of the one after it. */
export const tidy = (input: HTMLInputElement, { length, letters }: Rules) => {
	const caret = Number(input.selectionStart);
	const before = clean(input.value.slice(0, caret), letters);
	const after = clean(input.value.slice(caret), letters);
	const extra = Math.max(before.length + after.length - length, 0);
	const code = (before + after.slice(extra)).slice(0, length);
	const place = Math.min(before.length, length);
	if (input.value !== code) {
		input.value = code;
		input.setSelectionRange(place, place);
	}
	return { code, place };
};

/** A click on a cell selects its character, because the text itself is not where the cells are. Returns its place. */
export const selectCell = ({ clientX, currentTarget, detail }: MouseEvent<HTMLInputElement>, length: number) => {
	const { selectionEnd, selectionStart } = currentTarget;
	// The input lies over all cells, which are equally wide. Without a layout, as in jsdom, there are none.
	const { left, width } = currentTarget.getBoundingClientRect();
	if (width === 0 || detail > 1 || selectionStart !== selectionEnd) {
		return Number(selectionStart);
	}
	const cell = Math.min(Math.max(Math.floor(((clientX - left) / width) * length), 0), length - 1);
	currentTarget.setSelectionRange(cell, cell + 1);
	return Number(currentTarget.selectionStart);
};
