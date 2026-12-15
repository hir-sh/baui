interface Press {
	key: string;
	altKey: boolean;
	ctrlKey: boolean;
	metaKey: boolean;
}

const ltr = { ArrowLeft: -1, ArrowRight: 1 };
const rtl = { ArrowLeft: 1, ArrowRight: -1 };

/** Arrow steps along a row of items, which runs from the right in a right-to-left element. */
export const rowSteps = (element: Element) => (element.matches(":dir(rtl)") ? rtl : ltr);

/** Browser and system shortcuts keep their meaning: keys pressed with Alt, Ctrl or Meta are not ours. */
export const shortcut = ({ altKey, ctrlKey, metaKey }: Press) => altKey || ctrlKey || metaKey;

/**
 * Index one step away, wrapping at both ends. From -1, nothing is active, so a forward step reaches
 * the first item and a backward step the last.
 */
export const wrap = (from: number, step: number, count: number) => {
	const start = from === -1 && step < 0 ? 0 : from;
	return (start + step + count) % count;
};

/**
 * Index that a roving focus key moves to, wrapping at both ends. Home and End jump to the ends.
 * From -1, nothing has focus, so a backward step reaches the last item. Undefined means the key
 * is not ours.
 */
export const rove = (press: Press, steps: Partial<Record<string, number>>, count: number, from: number) => {
	if (shortcut(press)) {
		return undefined;
	}
	const ends: Partial<Record<string, number>> = { Home: 0, End: count - 1 };
	const end = ends[press.key];
	if (end !== undefined) {
		return end;
	}
	const step = steps[press.key];
	return step === undefined ? undefined : wrap(from, step, count);
};
