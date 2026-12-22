import { useState } from "react";

/**
 * Value of a prop that the caller may control. A controlled value follows the prop. Otherwise the
 * component keeps the last change, starting from initial. Each change goes to onChange either way.
 * Start names values that only the caller sets, such as "auto".
 */
export const useControlled = <T, Start = T>(
	value: T | Start | undefined,
	initial: () => T | Start,
	onChange?: (next: T) => void,
) => {
	const [own, setOwn] = useState(initial);
	const update = (next: T) => {
		setOwn(next);
		onChange?.(next);
	};
	return [value ?? own, update] as const;
};
