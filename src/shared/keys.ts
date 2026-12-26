type Keys = Pick<KeyboardEvent, "altKey" | "code" | "ctrlKey" | "defaultPrevented" | "key" | "metaKey" | "shiftKey">;

// Other alphabets report their own letter, so there the key's place on a Latin keyboard counts.
const named = (event: Keys, key: string) =>
	event.key.toLocaleLowerCase() === key.toLocaleLowerCase() ||
	(!/^[a-z]$/iu.test(event.key) && event.code === `Key${key.toUpperCase()}`);

/** Whether people pressed Ctrl or ⌘ and this key, and nothing else took it before. */
export const isShortcut = (event: Keys, key: string) =>
	!event.defaultPrevented &&
	(event.ctrlKey || event.metaKey) &&
	!event.altKey &&
	!event.shiftKey &&
	named(event, key);
