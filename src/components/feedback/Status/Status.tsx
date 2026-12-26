import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";
import type { MessageTone } from "@/shared/tones";

type StatusProps = ComponentPropsWithRef<"output"> & {
	/** Info, the default, success, warning or error. Each has its own symbol. All of them wait for a pause to be read out. */
	tone?: MessageTone | undefined;
};

/**
 * Mount an empty output first, then update children for polite announcements. Use Alert for a heading, actions or a
 * dismiss button.
 *
 * @use A short update in its place, such as "Saved" beside a form.
 * @instead Text with `tone="muted"` for the number of rows or results.
 * @instead Toast when the place may be out of view.
 * @instead Alert for problems and longer messages.
 * @avoid The error of a field. It stands in the Field.
 */
const Status = ({ className, tone = "info", ...props }: StatusProps) => (
	<output className={classes("baui-notice", className)} data-tone={tone} {...props} />
);

export default Status;
