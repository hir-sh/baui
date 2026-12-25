import { type RefObject, useCallback, useEffect, useRef, useState } from "react";

interface Count {
	duration: number | undefined;
	/** Changes when another message takes the place of this one. */
	id: number | undefined;
	message: boolean;
	onDismiss: () => void;
}

interface Hold {
	away: boolean;
	over: boolean;
}

// Browsers count in 32 bits, about 24.8 days, and run a longer timer at once. A message that long simply stays.
const longest = 2_147_483_647;

// A mouse click focuses a button without :focus-visible, so after the pointer leaves, the next
// message still times out.
const focused = (toast: HTMLElement | null) => Boolean(toast?.querySelector(":focus-visible"));

// Run count after each change of what holds the message.
const watch = (toast: HTMLElement | null, hold: Hold, count: () => void, signal: AbortSignal) => {
	const listen = (target: EventTarget | null, type: string, change?: () => Partial<Hold>) => {
		const update = () => {
			Object.assign(hold, change?.());
			count();
		};
		target?.addEventListener(type, update, { signal });
	};
	listen(toast, "focusin");
	listen(toast, "focusout");
	listen(toast, "pointerenter", () => ({ over: true }));
	listen(toast, "pointerleave", () => ({ over: false }));
	listen(document, "visibilitychange");
	// Moving focus into a frame also blurs the window, but the page keeps the focus. A toast inside a frame
	// can't tell its page from another window, so there only a hidden page holds the count. A visible window
	// that never had the focus counts as in use.
	listen(window, "blur", () => ({ away: window.parent === window && !document.hasFocus() }));
	listen(window, "focus", () => ({ away: false }));
};

/**
 * Dismiss the message after its duration. The pointer, keyboard focus inside and a window in the background each
 * hold the count, which restarts once none of them does. Returns the function that dismisses at once.
 */
export const useCountdown = (toastRef: RefObject<HTMLElement | null>, { duration, id, message, onDismiss }: Count) => {
	// The latest callback runs without restarting the count.
	const dismissRef = useRef(onDismiss);
	useEffect(() => {
		dismissRef.current = onDismiss;
	});
	// Each dismissal starts a fresh count, so a queue that shows its next message in onDismiss
	// gives that message the full duration.
	const [round, setRound] = useState(0);
	const dismiss = useCallback(() => {
		setRound((count) => count + 1);
		dismissRef.current();
	}, []);
	const holdRef = useRef({ away: false, over: false });
	useEffect(() => {
		const toast = toastRef.current;
		const hold = holdRef.current;
		const listening = new AbortController();
		let timer: ReturnType<typeof setTimeout> | undefined;
		// Reading the focus on every change also covers a button that left with its message.
		const count = () => {
			clearTimeout(timer);
			const held = hold.away || hold.over || document.hidden || focused(toast);
			if (message && !held && duration !== undefined && duration <= longest) {
				timer = setTimeout(dismiss, duration);
			}
		};
		// An empty toast has no box to leave.
		hold.over &&= message;
		watch(toast, hold, count, listening.signal);
		count();
		return () => {
			clearTimeout(timer);
			listening.abort();
		};
	}, [dismiss, duration, id, message, round, toastRef]);
	return dismiss;
};
