// A ref cannot be a control value, and one shared ref would tie every example on a docs page
// together. The control only says whether to pass a target, and each example passes its own ref.
const chosen = { current: null };

/** Select control for a focus prop: the default target, or the example's own element. */
export const focusTarget = (fallback: string, target: string) => ({
	control: "select",
	options: [fallback, target],
	mapping: { [fallback]: undefined, [target]: chosen },
});
