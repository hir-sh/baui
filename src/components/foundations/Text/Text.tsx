import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

type TextProps = ComponentPropsWithRef<"span"> & {
	/** Font size: sm for helper text, md for lists and tables, lg to lead, body for reading. */
	size?: "sm" | "md" | "lg" | "body";
	/** Separate without changing size: medium for labels, strong for names and values. */
	weight?: "regular" | "medium" | "strong";
	/** Color role: muted supports, positive, negative and warning carry status. Pair color with words. */
	tone?: "muted" | "positive" | "negative" | "warning";
	/** Align digits in columns of prices, dates and counts. */
	tabular?: boolean;
	/** Cut the text after this many lines with an ellipsis; makes it a block. Offer the full text, e.g. in a details view. */
	lines?: 1 | 2 | 3;
};

/**
 * Style inline copy; lines makes it a block. Use tabular for aligned numbers and tone="muted" for supporting text.
 *
 * @use Every text that is not a title.
 * @instead Heading for titles.
 * @tip Use `tone="muted"` only for the less important half of a pair, and `size="lg"` for the line under a page
 * title.
 */
const Text = ({ className, lines, size, tabular, tone, weight, ...props }: TextProps): ReactElement => (
	<span
		{...props}
		className={classes("baui-text", className)}
		data-lines={lines}
		data-size={size}
		data-tabular={tabular}
		data-tone={tone}
		data-weight={weight}
	/>
);

export default Text;
