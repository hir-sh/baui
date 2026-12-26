import type { ComponentPropsWithRef, ReactElement } from "react";

import MediaPlayer from "@/components/media/MediaPlayer";
import { classes } from "@/shared/classes";
import type { MediaLabels, PlayerProps } from "@/types/media";

/** One WebVTT captions file, with the language it is written in and a visible label. */
export type Captions = Omit<ComponentPropsWithRef<"track">, "kind"> & { src: string; srcLang: string; label: string };

/**
 * Audio player with a required captions track. Pass labels for Forma controls, which replace the browser's once
 * scripts run. Pass more languages as track children. Add a visible transcript beside it, since browsers do not show
 * captions for audio.
 *
 * @use A recording to listen to, such as a voice message or a podcast episode.
 * @instead Video when there is a picture to see.
 * @avoid Playing it before people ask for it.
 */
const Audio = ({
	captions,
	children,
	className,
	labels,
	playerProps,
	...props
}: ComponentPropsWithRef<"audio"> & {
	/** Captions in the language of the recording. Set default to show them unless people choose otherwise. */
	captions: Captions;
	/** Names for play, pause, the timeline and mute. Without them the browser's controls stay. */
	labels?: MediaLabels;
	/** Style the panel that holds the player once labels are given. Media props and ref stay on the media element. */
	playerProps?: PlayerProps;
}): ReactElement => (
	<MediaPlayer labels={labels} media={props} player={playerProps}>
		{(own) => (
			<audio controls {...props} {...own} className={classes("baui-audio", className)}>
				{children}
				<track kind="captions" {...captions} />
			</audio>
		)}
	</MediaPlayer>
);

export default Audio;
