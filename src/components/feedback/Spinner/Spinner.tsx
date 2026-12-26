import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { ToneName } from "@/shared/tones";

type SpinnerProps = Omit<ComponentPropsWithRef<"progress">, "max" | "value"> & {
	/** Says what is loading, such as "Loading orders". */
	"aria-label": string;
	/** Large fills an empty panel. The default is as tall as the text around it, as in a button. */
	size?: "large";
	/** Colors the arc. Without it the arc has the color of the text around it. */
	tone?: ToneName;
};

/**
 * Shows that work of unknown length is running. Use Progress when the amount done is known. Set aria-busy on the
 * region that is loading, since screen readers may not announce a new spinner. In a button, keep visible text such
 * as "Saving" beside it.
 *
 * @use A short wait of unknown length.
 * @instead Skeleton when you know what will appear.
 * @instead Progress when you know how much is done.
 * @instead Button with `loading` for an action people started.
 * @avoid One over the whole page. Show what is there already.
 */
const Spinner = ({ className, size, tone, ...props }: SpinnerProps): ReactElement => (
	<progress {...props} className={classes("baui-spinner", className)} data-size={size} data-tone={tone} />
);

export default Spinner;
