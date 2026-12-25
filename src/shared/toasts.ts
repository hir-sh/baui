import { filled } from "./content";
import type { MessageTone } from "./tones";

/** What a message can have besides its text. */
export interface ToastOptions {
	/** Tints the message and adds a symbol, so its kind shows without color too. Leave it out for a neutral one. */
	tone?: MessageTone | undefined;
	/** Milliseconds on screen instead of the Toast's own duration. Infinity keeps the message until someone dismisses it. */
	duration?: number | undefined;
	/** One button, such as Undo. Pressing it also removes the message. */
	action?: { label: string; onAction: () => void } | undefined;
}

/** A message on screen or waiting for its turn. */
export interface ToastMessage<Content> extends ToastOptions {
	close: () => void;
	id: number;
	message: Content;
}

/** Messages for one Toast, from createToasts. */
export interface Toasts<Content = string> {
	/** Show a message once the earlier ones have had their turn. Returns a function that takes it back. Call it in the browser, since nothing takes messages off a server's queue. An empty message shows nothing. */
	show: (message: Content, options?: ToastOptions) => () => void;
	/** Drop the message on screen and all waiting ones, such as after signing out. */
	clear: () => void;
	/** The message on screen. Toast reads it. */
	current: () => ToastMessage<Content> | undefined;
	/** Follow the message on screen. Toast uses it. Returns a function that stops. */
	subscribe: (listener: () => void) => () => void;
}

// Saving twice asks for the same words twice. The newer one takes the place of the older, so it is
// announced again at once instead of waiting. Two actions may undo different things, so both stay.
const repeats = <Content>(last: ToastMessage<Content> | undefined, next: ToastMessage<Content>) =>
	last !== undefined &&
	last.message === next.message &&
	last.tone === next.tone &&
	last.action === undefined &&
	next.action === undefined;

/**
 * Create one store per app, next to its other shared modules, and pass it to a Toast. Any code can then show a
 * message, such as a request handler outside React. Use createToasts<ReactNode>() for messages with markup.
 *
 * @use The store behind the one Toast of an app, so any code can show a message.
 */
export const createToasts = <Content = string>(): Toasts<Content> => {
	const listeners = new Set<() => void>();
	let count = 0;
	let queue: readonly ToastMessage<Content>[] = [];
	const update = (next: typeof queue) => {
		queue = next;
		for (const listener of listeners) {
			listener();
		}
	};
	return {
		show: (message, options) => {
			if (!filled(message)) {
				return () => undefined;
			}
			count += 1;
			const entry: ToastMessage<Content> = {
				...options,
				close: () => {
					update(queue.filter((item) => item !== entry));
				},
				id: count,
				message,
			};
			update([...(repeats(queue.at(-1), entry) ? queue.slice(0, -1) : queue), entry]);
			return entry.close;
		},
		clear: () => {
			update([]);
		},
		current: () => queue[0],
		subscribe: (listener) => {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
	};
};
