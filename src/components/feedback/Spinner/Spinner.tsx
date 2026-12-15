import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

type SpinnerProps = Omit<ComponentPropsWithRef<"progress">, "max" | "value"> & {
	/** Says what is loading, such as "Loading orders". */
	"aria-label": string;
	/** Large fills an empty panel in the primary color. The default follows the surrounding text, as in a button. */
	size?: "large";
};

/**
 * Shows that work of unknown length is running. Use Progress when the amount done is known.
 * Set aria-busy on the region that is loading, since screen readers may not announce a new
 * spinner. In a button, keep visible text such as "Saving" beside it.
 */
const Spinner = ({ className, size, ...props }: SpinnerProps): ReactElement => (
	<progress {...props} className={classes("baui-spinner", className)} data-size={size} />
);

export default Spinner;
