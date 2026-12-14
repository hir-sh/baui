import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

const tags = { 1: "h1", 2: "h2", 3: "h3", 4: "h4", 5: "h5", 6: "h6" } as const;

type HeadingProps = ComponentPropsWithRef<"h2"> & { level?: keyof typeof tags };

/** Use level 1 for the page title. Panel headings default to level 2. */
const Heading = ({ className, level = 2, ...props }: HeadingProps): ReactElement => {
	const Tag = tags[level];
	return <Tag {...props} className={classes("baui-heading", className)} />;
};

export default Heading;
