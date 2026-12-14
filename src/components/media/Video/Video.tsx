import { type ComponentPropsWithRef } from "react";

import type { Captions } from "@/components/media/Audio";
import { classes } from "@/shared/classes";

/** Supply a WebVTT captions track. Pass additional sources and tracks as children. */
const Video = ({
	captions,
	children,
	className,
	...props
}: ComponentPropsWithRef<"video"> & { captions: Captions }) => (
	<video className={classes("baui-video", className)} controls playsInline {...props}>
		{children}
		<track kind="captions" {...captions} />
	</video>
);

export default Video;
