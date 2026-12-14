import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

type TextProps = ComponentPropsWithRef<"span"> & {
	size?: "sm" | "md" | "lg" | "body";
	tone?: "muted" | "positive" | "negative";
	tabular?: boolean;
};

/** Style inline copy. Use tabular for aligned numbers and tone="muted" for supporting text. */
const Text = ({ className, size, tabular, tone, ...props }: TextProps): ReactElement => (
	<span
		{...props}
		className={classes("baui-text", className)}
		data-size={size}
		data-tabular={tabular}
		data-tone={tone}
	/>
);

export default Text;
