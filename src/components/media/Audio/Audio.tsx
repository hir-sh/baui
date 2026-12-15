import { type ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** One WebVTT captions file, with the language it is written in and a visible label. */
export type Captions = Omit<ComponentPropsWithRef<"track">, "kind"> & { src: string; srcLang: string; label: string };

/**
 * Native audio player with a required captions track. Pass more languages as track children.
 * Add a visible transcript beside it for browsers without audio text tracks.
 */
const Audio = ({
	captions,
	children,
	className,
	...props
}: ComponentPropsWithRef<"audio"> & {
	/** Captions in the language of the recording. Set default to show them unless people choose otherwise. */
	captions: Captions;
}) => (
	<audio className={classes("baui-audio", className)} controls {...props}>
		{children}
		<track kind="captions" {...captions} />
	</audio>
);

export default Audio;
