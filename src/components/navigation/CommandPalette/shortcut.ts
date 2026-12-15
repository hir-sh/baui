// Other alphabets report their own letter, so there the key's place on a Latin keyboard counts.
const named = (event: KeyboardEvent, key: string) =>
	event.key.toLocaleLowerCase() === key.toLocaleLowerCase() ||
	(!/^[a-z]$/iu.test(event.key) && event.code === `Key${key.toUpperCase()}`);

const pressed = (event: KeyboardEvent, key: string) =>
	!event.defaultPrevented &&
	(event.ctrlKey || event.metaKey) &&
	!event.altKey &&
	!event.shiftKey &&
	named(event, key);

/** Opens the palette with Ctrl or ⌘ and the key, or selects its search text when it is already open. */
export const listen = (id: string, key: string) => {
	const open = (event: KeyboardEvent) => {
		const palette = document.getElementById(id);
		if (!pressed(event, key) || !(palette instanceof HTMLDialogElement)) {
			return;
		}
		event.preventDefault();
		if (!palette.open) {
			palette.showModal();
		}
		palette.querySelector("input")?.select();
	};
	document.addEventListener("keydown", open);
	return () => {
		document.removeEventListener("keydown", open);
	};
};
