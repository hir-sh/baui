import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { ToneName } from "@/shared/tones";

type BadgeProps = ComponentPropsWithRef<"span"> & {
	/** Decorative icon before the text, such as a check for ready or a clock for waiting. It replaces the dot. */
	icon?: ReactElement | null;
	/** Color with a meaning. Status names keep their color: success green, warning amber, danger and error red, info blue. */
	tone?: ToneName;
	/** count shows a short number, such as unread items on a navigation link or a bell. */
	variant?: "label" | "count";
};

/**
 * Short written status, category or count. Tone and icon repeat what the text says.
 *
 * @use The state of one thing in a word, such as Paid, or a count beside a title.
 * @instead Tag for a value people can remove.
 * @instead Chip for a filter people switch on and off.
 * @instead Alert for a message in a full sentence.
 * @tip Keep one tone per meaning on all pages: success is done, warning waits for someone, danger is wrong.
 * @avoid A badge on every row. When all are marked, none stands out.
 */
const Badge = ({ children, className, icon, tone, variant, ...props }: BadgeProps): ReactElement => (
	<span {...props} className={classes("baui-badge", className)} data-tone={tone} data-variant={variant}>
		{icon && (
			<span aria-hidden="true" className="baui-badge-icon">
				{icon}
			</span>
		)}
		{children}
	</span>
);

export default Badge;
