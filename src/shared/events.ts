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

interface Press {
	altKey: boolean;
	ctrlKey: boolean;
	metaKey: boolean;
	shiftKey: boolean;
}

interface Click extends Press {
	nativeEvent: { composedPath: () => readonly object[] };
}

// Without a key held down. With one, browsers open a link in another tab or window, or save it.
const plain = ({ altKey, ctrlKey, metaKey, shiftKey }: Press) => ![altKey, ctrlKey, metaKey, shiftKey].includes(true);

const followed = 'a[href]:not([download]):is(:not([target]), [target=""], [target="_self" i])';

const isElement = (node: object): node is Pick<Element, "matches"> =>
	// The path ends with the document and the window, where a form with such a name is a property too.
	"matches" in node && typeof node.matches === "function";

/**
 * Whether a click leaves the page through a link, also when a router changes the page in place. What stands over the
 * page then closes. A link that opens another tab or saves a file keeps the reader here. React only reports clicks of
 * the main button.
 */
export const follows = (event: Click) =>
	// The path also holds what a web component draws inside the link, or a link that it draws itself.
	plain(event) && event.nativeEvent.composedPath().some((node) => isElement(node) && node.matches(followed));
