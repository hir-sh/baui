import { type ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

export type Captions = Omit<ComponentPropsWithRef<"track">, "kind"> & { src: string; srcLang: string; label: string };

/** Add a visible transcript beside the player for browsers without audio text tracks. */
const Audio = ({
	captions,
	children,
	className,
	...props
}: ComponentPropsWithRef<"audio"> & { captions: Captions }) => (
	<audio className={classes("baui-audio", className)} controls {...props}>
		{children}
		<track kind="captions" {...captions} />
	</audio>
);

export default Audio;
