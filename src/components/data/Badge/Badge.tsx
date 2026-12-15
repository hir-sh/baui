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

/** Short written status, category or count. Tone and icon repeat what the text says. */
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
