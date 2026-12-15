interface Press {
	key: string;
	altKey: boolean;
	ctrlKey: boolean;
	metaKey: boolean;
}

// Browser and system shortcuts keep their meaning.
const shortcut = ({ altKey, ctrlKey, metaKey }: Press) => altKey || ctrlKey || metaKey;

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
	if (step === undefined) {
		return undefined;
	}
	const start = from === -1 && step < 0 ? 0 : from;
	return (start + step + count) % count;
};
