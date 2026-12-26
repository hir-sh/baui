import { useEffect, useState } from "react";

// A part counts as read once its heading passes this share of the window.
const line = 0.3;

const partOf = (href: string) => {
	const id = href.slice(1);
	try {
		return document.getElementById(decodeURIComponent(id));
	} catch {
		// A bare percent sign, as in "#save-20%", is no code for a character.
		return document.getElementById(id);
	}
};

/** The last part whose heading stands in the upper part of the window, or the last one of all at the end of the page. */
const readCurrent = (hrefs: readonly string[]) => {
	const parts = hrefs.flatMap((href) => {
		const top = partOf(href)?.getBoundingClientRect().top;
		return top === undefined ? [] : [{ href, top }];
	});
	const { clientHeight, scrollHeight, scrollTop } = document.documentElement;
	const ended = scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 1;
	const reached = parts.filter(({ top }) => top <= clientHeight * (ended ? 1 : line));
	return (reached.at(-1) ?? parts[0])?.href;
};

/** The address of the part that people read, once scripts run. */
export const useCurrent = (items: readonly { href: string }[]) => {
	const [current, setCurrent] = useState<string>();
	const hrefs = items.map(({ href }) => href).join(" ");
	useEffect(() => {
		let frame = 0;
		const read = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				setCurrent(readCurrent(hrefs.split(" ")));
			});
		};
		read();
		// Capture also hears a scrolling element around the text.
		window.addEventListener("scroll", read, { capture: true, passive: true });
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("scroll", read, { capture: true });
		};
	}, [hrefs]);
	return current;
};
