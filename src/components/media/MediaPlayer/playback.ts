import { useMemo, useSyncExternalStore } from "react";

import { supported } from "@/shared/language";

/** The player, its media element and what the controls show. The element and the document own every value. */
export interface Playback {
	frame: HTMLElement;
	media: HTMLMediaElement;
	/** The player's own language or the one it inherits from the page. */
	lang: string | undefined;
	paused: boolean;
	muted: boolean;
	time: number;
	duration: number;
	captions: boolean;
	full: boolean;
	canFill: boolean;
}

// Every event after which one of the values above can differ.
const changes = [
	"durationchange",
	"emptied",
	"loadedmetadata",
	"pause",
	"play",
	"seeking",
	"timeupdate",
	"volumechange",
];

const ignore = () => undefined;

/** Tracks that can show over the picture. Chapters, descriptions and metadata never do. */
const captionTracks = (media: HTMLMediaElement) =>
	Array.from(media.textTracks).filter((track) => ["captions", "subtitles"].includes(track.kind));

// A live stream reports an infinite duration and a new source none yet. Both leave the slider at its start.
const read = (frame: HTMLElement, media: HTMLMediaElement): Playback => ({
	frame,
	media,
	lang: frame.closest("[lang]")?.getAttribute("lang") ?? undefined,
	paused: media.paused,
	muted: media.muted,
	time: media.currentTime,
	duration: Number.isFinite(media.duration) ? media.duration : 0,
	captions: captionTracks(media).some((track) => track.mode === "showing"),
	full: document.fullscreenElement === frame,
	canFill: document.fullscreenEnabled,
});

// Without a player in the page there is nothing to show, as on the server.
const quiet = { subscribe: () => ignore, read: (): Playback | undefined => undefined };

// A store over the audio or video element in the player. Its snapshot changes only when an event reports a change.
const follow = (frame: HTMLElement | null) => {
	const media = frame?.querySelector<HTMLMediaElement>(":scope > audio, :scope > video");
	if (!frame || !media) {
		return quiet;
	}
	let current = read(frame, media);
	return {
		subscribe: (notify: () => void) => {
			const listening = new AbortController();
			const { signal } = listening;
			const update = () => {
				current = read(frame, media);
				notify();
			};
			for (const type of changes) {
				media.addEventListener(type, update, { signal });
			}
			media.textTracks.addEventListener("change", update, { signal });
			document.addEventListener("fullscreenchange", update, { signal });
			// No event reports a page that switches its language.
			const language = new MutationObserver(update);
			language.observe(document, { attributeFilter: ["lang"], subtree: true });
			// Catch anything that changed between the render and now.
			current = read(frame, media);
			return () => {
				listening.abort();
				language.disconnect();
			};
		},
		read: () => current,
	};
};

/** Follow the media element and the document, so the controls show their current state. */
export const usePlayback = (frame: HTMLElement | null) => {
	const store = useMemo(() => follow(frame), [frame]);
	return useSyncExternalStore(store.subscribe, store.read, quiet.read);
};

/** Start or pause. A blocked or interrupted start leaves the media paused, which the controls show. */
export const togglePlay = (media: HTMLMediaElement) => {
	if (media.paused) {
		media.play().catch(ignore);
	} else {
		media.pause();
	}
};

/** Silence the sound or bring it back. */
export const toggleMute = (media: HTMLMediaElement) => {
	media.muted = !media.muted;
};

/** Move to a time in seconds. */
export const seek = (media: HTMLMediaElement, time: number) => {
	media.currentTime = time;
};

/**
 * Hide the captions, or show the captions or subtitles marked default, else the required track
 * the component renders last. Hidden tracks keep their cues, so showing them again is instant.
 */
export const toggleCaptions = (media: HTMLMediaElement) => {
	const tracks = captionTracks(media);
	const shown = tracks.filter((track) => track.mode === "showing");
	for (const track of shown) {
		track.mode = "hidden";
	}
	if (shown.length === 0) {
		// Descriptions and chapters may each mark a default of their own.
		const defaults = Array.from(media.querySelectorAll<HTMLTrackElement>("track[default]"), (node) => node.track);
		const track = tracks.find((item) => defaults.includes(item)) ?? tracks.at(-1);
		if (track) {
			track.mode = "showing";
		}
	}
};

/** Fill the screen with the whole player, so its controls stay, or return to the page. */
export const toggleFill = (frame: HTMLElement) => {
	const request = document.fullscreenElement === frame ? document.exitFullscreen() : frame.requestFullscreen();
	request.catch(ignore);
};

/** A time as the clock reads it, such as 1:05 or 1:02:05, in the digits of the page's language. */
export const clock = (seconds: number, lang: string | undefined) => {
	const whole = Math.floor(seconds);
	const locale = supported(lang);
	const plain = new Intl.NumberFormat(locale);
	const pair = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 });
	const minutes = Math.floor(whole / 60);
	const second = pair.format(whole % 60);
	return minutes < 60
		? `${plain.format(minutes)}:${second}`
		: `${plain.format(Math.floor(minutes / 60))}:${pair.format(minutes % 60)}:${second}`;
};
