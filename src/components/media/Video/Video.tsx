import type { ComponentPropsWithRef, ReactElement } from "react";

import type { Captions } from "@/components/media/Audio";
import MediaPlayer from "@/components/media/MediaPlayer";
import { classes } from "@/shared/classes";
import type { PlayerProps, VideoLabels } from "@/types/media";

/**
 * Video that plays inline, with a required captions track. Pass labels for Forma controls below the picture, which
 * replace the browser's once scripts run. Pass more languages, sources and descriptions as children. The captions
 * toggle shows the track marked default.
 *
 * @use A film to watch on the page, such as a tour of the product.
 * @instead Audio when there is nothing to see.
 * @avoid Playing it with sound before people ask for it.
 */
const Video = ({
	captions,
	children,
	className,
	labels,
	playerProps,
	...props
}: ComponentPropsWithRef<"video"> & {
	/** Captions in the language of the video. Set default to show them unless people choose otherwise. */
	captions: Captions;
	/** Names for play, pause, the timeline, mute, captions and full screen. Without them the browser's controls stay. */
	labels?: VideoLabels;
	/** Style the panel that holds the player once labels are given. Media props and ref stay on the media element. */
	playerProps?: PlayerProps;
}): ReactElement => (
	<MediaPlayer labels={labels} media={props} player={playerProps}>
		{(own) => (
			<video controls playsInline {...props} {...own} className={classes("baui-video", className)}>
				{children}
				<track kind="captions" {...captions} />
			</video>
		)}
	</MediaPlayer>
);

export default Video;
