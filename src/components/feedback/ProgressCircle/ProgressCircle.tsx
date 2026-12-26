import type { ComponentPropsWithRef, CSSProperties, ReactElement } from "react";

import { classes } from "@/shared/classes";
import { shareOf } from "@/shared/reading";
import type { ToneName } from "@/shared/tones";

type ProgressCircleProps = Omit<ComponentPropsWithRef<"progress">, "children" | "max" | "value"> & {
	/** Says what is done, such as "Profile complete". Show the amount as text beside the ring too. */
	"aria-label": string;
	/** The amount done, from 0 to max. */
	value: number;
	/** Defaults to 1, so pass 0.72 for 72%, or set max={100} to pass percentages. */
	max?: number;
	/** Colors the amount done, such as to match a category. It is dark by default. */
	tone?: ToneName;
};

/**
 * Shows how much of a known amount is done, as a compact ring for cards, rows and checklists. Use Progress for a
 * full-width bar and Spinner when the amount is unknown.
 *
 * @use How much of a goal is done, where there is little room, such as in a row or a tile.
 * @instead Progress for a full width.
 * @instead Breakdown with `variant="ring"` for the parts of a total.
 * @avoid Several side by side to compare. Bars are easier to compare than circles.
 */
const ProgressCircle = ({ className, max = 1, style, tone, value, ...props }: ProgressCircleProps): ReactElement => {
	// Like the native bar, a max of zero or less counts as 1, and a missing value as none done.
	const share = shareOf({ max: max > 0 ? max : 1, min: 0, value }) || 0;
	// The ring reads the share as a custom property, since CSS cannot read the value attribute yet.
	const ring: CSSProperties & Record<"--baui-progress-done", string> = {
		...style,
		"--baui-progress-done": `${String(share * 100)}%`,
	};
	return (
		<progress
			{...props}
			className={classes("baui-progress-circle", className)}
			data-tone={tone}
			max={max}
			style={ring}
			value={value}
		/>
	);
};

export default ProgressCircle;
