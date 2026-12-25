/** How long a finger rests on a control until its tip shows, in milliseconds. */
const hold = 500;

const within = (area: HTMLElement, { relatedTarget }: PointerEvent) =>
	relatedTarget instanceof Node && area.contains(relatedTarget);

interface Parts {
	control: HTMLElement;
	hide: () => void;
	show: () => void;
	signal: AbortSignal;
	tip: HTMLElement;
}

// The mouse may move from the control onto the tip and back.
const followMouse = ({ control, hide, show, signal, tip }: Parts) => {
	const leaveFor = (other: HTMLElement) => (event: PointerEvent) => {
		if (event.pointerType === "mouse" && !within(other, event) && !control.matches(":focus-visible")) {
			hide();
		}
	};
	const enter = ({ pointerType }: PointerEvent) => {
		if (pointerType === "mouse") {
			show();
		}
	};
	control.addEventListener("pointerenter", enter, { signal });
	control.addEventListener("pointerleave", leaveFor(tip), { signal });
	tip.addEventListener("pointerleave", leaveFor(control), { signal });
};

// The key that moves the focus is let go on the control it reached. Focus that a closing menu or dialog gives back shows
// nothing: nobody asked, and browsers open no popover while they close one.
const closing = new Set([" ", "Enter", "Escape"]);

const followKeyboard = ({ control, hide, show, signal }: Parts) => {
	let reached = false;
	const focus = () => {
		reached = control.matches(":focus-visible");
	};
	const release = ({ key }: KeyboardEvent) => {
		if (reached && !closing.has(key)) {
			show();
		}
		reached = false;
	};
	control.addEventListener("focus", focus, { signal });
	control.addEventListener("keyup", release, { signal });
	control.addEventListener("blur", hide, { signal });
};

// A tap runs the control. A finger that rests on it shows the tip instead, until it lifts.
const followFinger = ({ control, hide, show, signal }: Parts) => {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let held = false;
	const rest = ({ pointerType }: PointerEvent) => {
		held = false;
		// A second finger starts over.
		clearTimeout(timer);
		if (pointerType === "touch") {
			timer = setTimeout(() => {
				held = true;
				show();
			}, hold);
		}
	};
	const lift = ({ pointerType }: PointerEvent) => {
		clearTimeout(timer);
		if (pointerType === "touch") {
			hide();
		}
	};
	const click = (event: MouseEvent) => {
		// A key press has no detail, so it still runs the control after a finger slid off.
		if (held && event.detail > 0) {
			event.preventDefault();
			event.stopImmediatePropagation();
		}
		held = false;
	};
	control.addEventListener("pointerdown", rest, { signal });
	for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) {
		control.addEventListener(type, lift, { signal });
	}
	control.addEventListener("click", click, { signal });
	signal.addEventListener("abort", () => {
		clearTimeout(timer);
	});
};

/** Shows the tip while people point at the control, reach it with the keyboard or rest a finger on it. */
export const attach = (control: HTMLElement, tip: HTMLElement) => {
	const listening = new AbortController();
	// Older browsers have no popovers and show the words beside the control.
	const hint: Partial<HTMLElement> = tip;
	const parts = {
		control,
		hide: () => hint.hidePopover?.(),
		show: () => {
			if (!control.matches(":disabled")) {
				hint.showPopover?.({ source: control });
			}
		},
		signal: listening.signal,
		tip,
	};
	followMouse(parts);
	followKeyboard(parts);
	// A long press on a link opens the browser's own menu.
	if (!control.matches("a")) {
		followFinger(parts);
	}
	return () => {
		listening.abort();
	};
};
