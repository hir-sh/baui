/** Whether a slot renders anything. Conditional content such as `{saved && <Button />}` may leave false. */
export const filled = <T>(node: T): node is Exclude<T, false | "" | null | undefined> =>
	node !== undefined && node !== null && node !== false && node !== "";

/** The address of a picture. An empty one counts as none, so the browser never requests the page itself. */
export const given = (source: string | undefined) => (source === "" ? undefined : source);

// Attributes that mean something on any element: global ones, ARIA and data.
const anywhere = /^(?:aria-|data-)|^(?:dir|hidden|id|lang|style|title)$/u;

/** What the words in place of a picture keep of its attributes, so a link or a description still finds them. */
export const forwarded = (props: object) =>
	Object.fromEntries(Object.entries(props).filter(([key]) => anywhere.test(key)));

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

interface Described {
	"aria-describedby"?: string | undefined;
	"aria-label"?: string | undefined;
}

/**
 * What describes a control with a tip: the tip, after what the caller names. A tip that only repeats the control's name,
 * as on an icon, adds nothing to hear.
 */
export const describe = (
	{ "aria-describedby": description, "aria-label": name }: Described,
	tip: unknown,
	id: string,
) => {
	const repeats = name?.includes(String(tip)) === true;
	return !filled(tip) || repeats ? description : [description, id].filter(filled).join(" ");
};
