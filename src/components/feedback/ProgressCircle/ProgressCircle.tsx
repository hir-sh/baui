import type { ComponentPropsWithRef, CSSProperties, ReactElement } from "react";

import { classes } from "@/shared/classes";

type ProgressCircleProps = Omit<ComponentPropsWithRef<"progress">, "children" | "max" | "value"> & {
	/** Says what is done, such as "Profile complete". Show the amount as text beside the ring too. */
	"aria-label": string;
	/** The amount done, from 0 to max. */
	value: number;
	/** Defaults to 1, so pass 0.72 for 72%, or set max={100} to pass percentages. */
	max?: number;
};

/**
 * Shows how much of a known amount is done, as a compact ring for cards, rows and checklists.
 * Use Progress for a full-width bar and Spinner when the amount is unknown.
 */
const ProgressCircle = ({ className, max = 1, style, value, ...props }: ProgressCircleProps): ReactElement => {
	// A zero max or a missing value draws an empty ring instead of an invalid gradient.
	const share = Math.min(Math.max((max > 0 ? value / max : 0) || 0, 0), 1);
	// The ring reads the share as a custom property, since CSS cannot read the value attribute yet.
	const ring: CSSProperties & Record<"--baui-progress-done", string> = {
		...style,
		"--baui-progress-done": `${String(share * 100)}%`,
	};
	return (
		<progress
			{...props}
			className={classes("baui-progress-circle", className)}
			max={max}
			style={ring}
			value={value}
		/>
	);
};

export default ProgressCircle;
