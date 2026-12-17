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

/**
 * Marks the value a key moved to on its container, so focus can follow once the caller selects it. A move
 * the caller rejected must not pull focus later, so each key press starts afresh and undefined forgets it.
 */
export const pendMove = (container: Element | null, next: string | undefined) => {
	if (next === undefined) {
		container?.removeAttribute("data-pending");
	} else {
		container?.setAttribute("data-pending", next);
	}
};

/**
 * Whether focus follows the selected value: a key moved to it and focus is still inside the container or
 * nowhere. Each selection settles the pending move.
 */
export const followsMove = (container: Element, value: string) => {
	const pending = container.getAttribute("data-pending");
	container.removeAttribute("data-pending");
	const { activeElement, body } = container.ownerDocument;
	return pending === value && (activeElement === body || container.contains(activeElement));
};

/**
 * Forgets a pending move once focus leaves an item and settles. An item that left the page with an
 * accepted move is no longer inside its container by then, so the move stays for the selection to finish.
 */
export const forgetMove = (item: Element, container: string) => {
	queueMicrotask(() => {
		pendMove(item.closest(container), undefined);
	});
};
