import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

const tags = { 1: "h1", 2: "h2", 3: "h3", 4: "h4", 5: "h5", 6: "h6" } as const;

type HeadingProps = ComponentPropsWithRef<"h2"> & {
	/** Outline level from 1 to 6. Use 1 for the page title. */
	level?: keyof typeof tags;
	/** Look like level 1, 2 or 3 without changing the outline, e.g. a dialog title that reads as a subsection. Levels 4 to 6 look like 3. display is for landing pages: large for a section, largest for level 1. */
	size?: 1 | 2 | 3 | "display";
};

/**
 * Use level 1 for the page title. Panel headings default to level 2.
 *
 * @use The title of the page or of a section.
 * @instead Text for everything that is not a title, however large.
 * @tip Say what people find there, in a few words and in sentence case. One level 1 per page.
 * @avoid Choosing the `level` for its size. The level is the outline of the page, and `size` sets the look.
 */
const Heading = ({ className, level = 2, size, ...props }: HeadingProps): ReactElement => {
	const Tag = tags[level];
	return <Tag {...props} className={classes("baui-heading", className)} data-size={size} />;
};

export default Heading;
