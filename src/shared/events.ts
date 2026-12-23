/** Run a component's own handler, then the caller's native handler with the same event. */
export const chain =
	<E>(own: (event: E) => void, theirs: ((event: E) => void) | undefined) =>
	(event: E) => {
		own(event);
		theirs?.(event);
	};

/** Close, cancel and toggle don't bubble in browsers, but React also hands a component those of the ones inside it. Skip them. */
export const direct =
	<E extends { currentTarget: unknown; target: unknown }>(handle: (event: E) => void) =>
	(event: E) => {
		if (event.target === event.currentTarget) {
			handle(event);
		}
	};
