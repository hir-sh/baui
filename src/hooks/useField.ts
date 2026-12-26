import { type Ref, useCallback, useState } from "react";

import { shareRef } from "@/shared/refs";

import { useFormReset } from "./useFormReset";

/**
 * The native input of a control that keeps its own value, and the ref that hands it to the caller too. Restore runs
 * after a form reset.
 */
export const useField = <T extends HTMLInputElement | HTMLTextAreaElement = HTMLInputElement>(
	ref: Ref<T> | undefined,
	restore: () => void,
) => {
	const [input, setInput] = useState<T | null>(null);
	const attach = useCallback(
		(node: T) => {
			setInput(node);
			return shareRef(ref, node);
		},
		[ref],
	);
	useFormReset(input, restore);
	return [input, attach] as const;
};

/** Sets a number or a date like a person would, so React, the form and every listener hear of it if it changed. */
export const enter = (input: HTMLInputElement, change: (input: HTMLInputElement) => void) => {
	const { value } = input;
	change(input);
	if (input.value === value) {
		return;
	}
	input.dispatchEvent(new Event("input", { bubbles: true }));
	input.dispatchEvent(new Event("change", { bubbles: true }));
};
