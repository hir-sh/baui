import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type StepperProps = ComponentPropsWithRef<"ol"> & {
	/** Lay steps out in a row, or in a column for side panels and long step names. Defaults to "horizontal". */
	orientation?: "horizontal" | "vertical";
	/** Keep the marks in one row where the names have no room, and show only the name of the current step below them. Without it the steps stack there. */
	compact?: boolean;
};

/**
 * List Step children in order. Set start for a flow that continues on another page.
 *
 * @use Where people are in a task of three to six steps, such as a checkout.
 * @instead Tabs for parts in any order.
 * @instead Timeline for what happened already.
 * @tip Keep what people entered when they go back, and check each step before the next one.
 * @avoid Steps for a form that fits on one page.
 */
const Stepper = ({ className, compact = false, orientation = "horizontal", ...props }: StepperProps) => (
	<div className="baui-stepper-room">
		<ol
			{...props}
			className={classes("baui-stepper", className)}
			data-compact={compact || undefined}
			data-orientation={orientation}
		/>
	</div>
);

export default Stepper;
