import type { ComponentPropsWithoutRef } from "react";

/** Names for a player's own controls, in the page's language. */
export interface MediaLabels {
	/** Names the button that starts playback, such as "Play". */
	play: string;
	/** Names the same button while the media plays, such as "Pause". */
	pause: string;
	/** Names the slider that moves through the recording, such as "Seek". */
	seek: string;
	/** Names the toggle that silences the sound, such as "Mute". It reads as pressed while muted. */
	mute: string;
	/** Reads the slider's place in words, such as (elapsed, total) => `${elapsed} of ${total}`. Defaults to elapsed / total. */
	position?: (elapsed: string, total: string) => string;
}

/** Names for a video player's own controls, which add captions and full screen. */
export type VideoLabels = MediaLabels & {
	/** Names the toggle that shows the captions over the picture, such as "Captions". */
	captions: string;
	/** Names the toggle that fills the screen with the player, such as "Full screen". */
	fullscreen: string;
};

/** Props for the panel around a player's media element. It takes its name, direction and language from the media element. */
export type PlayerProps = Omit<
	ComponentPropsWithoutRef<"div">,
	"aria-label" | "aria-labelledby" | "children" | "dir" | "lang" | "role"
>;
