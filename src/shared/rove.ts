import { fold } from "./options";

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
 * Index of the next item that starts with the typed letter, as in a file manager. After the last item the search goes on
 * at the first. Undefined means the key is no letter or no item starts with it.
 */
export const seek = (press: Press, labels: readonly string[], from: number) => {
	// Nothing is left of an accent by itself, such as ^, and every label starts with nothing.
	const letter = fold(press.key);
	if (shortcut(press) || press.key.length !== 1 || letter === "") {
		return undefined;
	}
	const starts = labels.map((label, index) => index !== from && fold(label.trim()).startsWith(letter));
	const next = [starts.indexOf(true, from + 1), starts.indexOf(true)];
	return next.find((index) => index !== -1);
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
 * nowhere. Each selection settles the pending move. In a shadow root the document's active element is only
 * the host, so the container itself tells whether it holds focus.
 */
export const followsMove = (container: Element, value: string) => {
	const pending = container.getAttribute("data-pending");
	container.removeAttribute("data-pending");
	const { activeElement, body } = container.ownerDocument;
	return pending === value && (activeElement === body || container.matches(":focus-within"));
};

/** Forgets a pending move once focus leaves an item of the container and settles. */
export const forgetMove = (container: Element | null) => {
	queueMicrotask(() => {
		pendMove(container, undefined);
	});
};
