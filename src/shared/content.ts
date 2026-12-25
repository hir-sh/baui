/** Whether a slot renders anything. Conditional content such as `{saved && <Button />}` may leave false. */
export const filled = <T>(node: T): node is Exclude<T, false | "" | null | undefined> =>
	node !== undefined && node !== null && node !== false && node !== "";

/** The note and the error of a field or a group, as far as there are any. Screen readers read an error once it shows. */
export const messages = <T>(id: string, note: T, error: T) =>
	[
		{ id: `${id}-help`, content: note, role: undefined },
		{ id: `${id}-error`, content: error, role: "alert" },
	].filter(({ content }) => filled(content));

/** The ids for aria-describedby: what the caller names first, then the messages. */
export const describedBy = (own: string | undefined, notes: readonly { id: string }[]) =>
	[own, ...notes.map(({ id }) => id)].filter(Boolean).join(" ") || undefined;

/** Controls in a fieldset without a name of its own belong to the FieldGroup around it, so it is no second group. */
export const groupRole = (...names: unknown[]) => (names.some(filled) ? undefined : "none");
