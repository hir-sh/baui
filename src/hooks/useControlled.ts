import { useState } from "react";

/**
 * Value of a prop that the caller may control. A controlled value follows the prop. Otherwise the
 * component keeps the last change, starting from initial. Each change goes to onChange either way.
 */
export const useControlled = <T>(value: T | undefined, initial: () => T, onChange?: (next: T) => void) => {
	const [own, setOwn] = useState(initial);
	const update = (next: T) => {
		setOwn(next);
		onChange?.(next);
	};
	return [value ?? own, update] as const;
};
