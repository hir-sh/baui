import { useState } from "react";

import { useControlled } from "./useControlled";

interface FieldValue<T> {
	defaultValue: T | undefined;
	/** What the field shows before anyone sets it. */
	empty: T;
	onValueChange: ((next: T) => void) | undefined;
	value: T | undefined;
}

/**
 * Value of a field that the caller may control, and what brings back its first one after a form reset. A controlled
 * field without a default returns to the value it started with.
 */
export const useFieldValue = <T>({ defaultValue, empty, onValueChange, value }: FieldValue<T>) => {
	const [first] = useState(() => value);
	const start = defaultValue ?? first ?? empty;
	const [current, change] = useControlled<T>(value, () => start, onValueChange);
	const restore = () => {
		change(start);
	};
	return [current, change, restore] as const;
};
