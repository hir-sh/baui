type Target<T> = ((node: T | null) => unknown) | { current: T | null } | null | undefined;

const callable = (value: unknown): value is () => void => typeof value === "function";

/** Give a node to a caller's ref and return the cleanup React 19 runs instead of passing null. */
export const shareRef = <T>(ref: Target<T>, node: T) => {
	if (typeof ref === "function") {
		const cleanup = ref(node);
		return () => {
			if (callable(cleanup)) {
				cleanup();
			} else {
				ref(null);
			}
		};
	}
	if (ref) {
		ref.current = node;
	}
	return () => {
		if (ref) {
			ref.current = null;
		}
	};
};
