import process from "node:process";

import { act, screen } from "@testing-library/react";

export const labels = { play: "Play", pause: "Pause", seek: "Seek", mute: "Mute" };
export const videoLabels = { ...labels, captions: "Captions", fullscreen: "Full screen" };
export const captions = { label: "English", src: "en.vtt", srcLang: "en" };

export interface Track {
	kind: string;
	mode: string;
}

/** jsdom has no playback, so a media element gets a small model of its state. Pass attach as its ref. */
export const model = (tracks: Track[] = []) => {
	const state = { paused: true, duration: Number.NaN, time: 0, muted: false, play: async () => Promise.resolve() };
	const list = Object.assign(new EventTarget(), { length: tracks.length }, tracks);
	let node: HTMLMediaElement | null = null;
	const attach = (media: HTMLMediaElement | null) => {
		if (media === null) {
			return;
		}
		node = media;
		Object.defineProperties(media, {
			paused: { get: () => state.paused },
			duration: { get: () => state.duration },
			currentTime: {
				get: () => state.time,
				set: (time: number) => {
					state.time = time;
				},
			},
			muted: {
				get: () => state.muted,
				set: (muted: boolean) => {
					state.muted = muted;
				},
			},
			play: {
				value: async () => {
					state.paused = false;
					return state.play();
				},
			},
			pause: {
				value: () => {
					state.paused = true;
				},
			},
			textTracks: { value: list },
		});
	};
	const element = () => {
		if (node === null) {
			throw new Error("The media element is not attached");
		}
		return node;
	};
	return { attach, element, list, state };
};

/** Dispatch an event the way the browser would after a change. */
export const fire = (target: EventTarget, type: string) => {
	act(() => {
		target.dispatchEvent(new Event(type));
	});
};

/** The outline of a button's icon, which changes with its state. */
export const shape = (name: string) =>
	screen.getByRole("button", { name }).querySelector("path")?.getAttribute("d") ?? "";

/** Whether every promise the action rejects is handled, so no error reaches the page. */
export const handled = async (action: () => void) => {
	const unhandled: unknown[] = [];
	const collect = (reason: unknown) => {
		unhandled.push(reason);
	};
	process.on("unhandledRejection", collect);
	act(action);
	await new Promise((resolve) => {
		setTimeout(resolve, 10);
	});
	process.off("unhandledRejection", collect);
	return unhandled.length === 0;
};
