import { type ComponentPropsWithRef } from "react";

import type { Captions } from "@/components/media/Audio";
import { classes } from "@/shared/classes";

/**
 * Native video that plays inline, with a required captions track.
 * Pass more languages, sources and descriptions as children.
 */
const Video = ({
	captions,
	children,
	className,
	...props
}: ComponentPropsWithRef<"video"> & {
	/** Captions in the language of the video. Set default to show them unless people choose otherwise. */
	captions: Captions;
}) => (
	<video className={classes("baui-video", className)} controls playsInline {...props}>
		{children}
		<track kind="captions" {...captions} />
	</video>
);

export default Video;
