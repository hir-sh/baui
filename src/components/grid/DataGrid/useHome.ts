import { useLayoutEffect, useRef } from "react";

/** Brings the focus back into the grid when the bar for picked rows leaves with it. */
export const useHome = () => {
	const everyRef = useRef<HTMLInputElement>(null);
	const statusRef = useRef<HTMLParagraphElement>(null);
	const lostRef = useRef(false);
	// Only now is it known whether the checkbox stays: without rows it leaves or turns off together with the bar.
	useLayoutEffect(() => {
		if (lostRef.current) {
			lostRef.current = false;
			const every = everyRef.current;
			(every?.disabled === false ? every : statusRef.current)?.focus({ preventScroll: true });
		}
	});
	return { everyRef, lostRef, statusRef };
};
