import { useCallback, useRef } from "react";

/** Moves a row of pictures. Only the row scrolls, never the page around it. */
export const useRow = (row: HTMLElement | null, index: number) => {
	// The picture that the row is on its way to. Once the row stands still for a moment, there is none.
	const targetRef = useRef<number>(undefined);
	const timerRef = useRef<number>(undefined);
	const slideAt = useCallback((place: number) => row?.children.item(place), [row]);
	const scrollTo = useCallback(
		(place: number, behavior?: ScrollBehavior) => {
			const slide = slideAt(place);
			if (slide instanceof HTMLElement) {
				row?.scrollTo({ left: slide.offsetLeft, ...(behavior && { behavior }) });
			}
		},
		[row, slideAt],
	);
	const moving = () => {
		window.clearTimeout(timerRef.current);
		timerRef.current = window.setTimeout(() => {
			targetRef.current = undefined;
		}, 200);
	};
	return {
		moving,
		scrollTo,
		/** A second press during the movement counts from where the first one leads. */
		step: (by: -1 | 1) => {
			const next = (targetRef.current ?? index) + by;
			if (slideAt(next)) {
				targetRef.current = next;
				moving();
				scrollTo(next);
			}
		},
	};
};
