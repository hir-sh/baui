import { isShortcut } from "@/shared/keys";

/** Opens the palette with Ctrl or ⌘ and the key, or selects its search text when it is already open. */
export const listen = (id: string, key: string) => {
	const open = (event: KeyboardEvent) => {
		const palette = document.getElementById(id);
		if (!isShortcut(event, key) || !(palette instanceof HTMLDialogElement)) {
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
