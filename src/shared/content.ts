/** Whether a slot renders anything. Conditional content such as `{saved && <Button />}` may leave false. */
export const filled = <T>(node: T): node is Exclude<T, false | "" | null | undefined> =>
	node !== undefined && node !== null && node !== false && node !== "";
