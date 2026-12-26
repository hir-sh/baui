import { useEffect, useRef } from "react";

/** Runs restore after the form of a control was reset, unless a listener cancels the reset. */
export const useFormReset = (control: { form: HTMLFormElement | null } | null | undefined, restore: () => void) => {
	const restoreRef = useRef(restore);
	useEffect(() => {
		restoreRef.current = restore;
	});
	useEffect(() => {
		const form = control?.form;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const reset = (event: Event) => {
			timer = setTimeout(() => {
				if (!event.defaultPrevented) {
					restoreRef.current();
				}
			});
		};
		form?.addEventListener("reset", reset);
		return () => {
			clearTimeout(timer);
			form?.removeEventListener("reset", reset);
		};
	}, [control]);
};
