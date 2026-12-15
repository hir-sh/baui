/** Run a component's own handler, then the caller's native handler with the same event. */
export const chain =
	<E>(own: (event: E) => void, theirs: ((event: E) => void) | undefined) =>
	(event: E) => {
		own(event);
		theirs?.(event);
	};
