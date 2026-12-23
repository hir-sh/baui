import { afterEach, beforeEach, vi } from "vitest";

// jsdom hides every datalist and cannot scroll. The stylesheet shows the open list under the field.
const style = document.createElement("style");
style.textContent = ".baui-suggest-popup datalist { display: block }";

/** Records the elements scrolled into view. */
export const scrolled = vi.fn();

/** Reports whether the component took over a key: window listeners run after React's. */
export const prevented = vi.fn<(defaulted: boolean) => void>();
const listen = (event: KeyboardEvent) => {
	prevented(event.defaultPrevented);
};

/** Shows open lists in jsdom and records scrolling and handled keys in every test of a file. */
export const watchLists = () => {
	beforeEach(() => {
		document.head.append(style);
		window.addEventListener("keydown", listen);
		Element.prototype.scrollIntoView = scrolled;
	});
	afterEach(() => {
		style.remove();
		window.removeEventListener("keydown", listen);
		vi.clearAllMocks();
	});
};
