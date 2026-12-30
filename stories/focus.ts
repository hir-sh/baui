// A ref cannot be a control value, and one shared ref would tie every example on a docs page
// together. The control only says whether to pass a target, and each example passes its own ref.
const chosen = { current: null };

/** Select control for a focus prop: the default target, the example's own element, or a value that the prop takes as it is. */
export const focusTarget = (fallback: string, target: string, ...values: string[]) => ({
	control: "select",
	options: [fallback, target, ...values],
	mapping: { [fallback]: undefined, [target]: chosen },
});
