import { classes } from "@/shared/classes";
import type { Destination } from "@/types/navigation";

/** Place first in the tab order. Point href to the main content with tabIndex={-1}. */
const SkipLink = ({ children, className, ...props }: Destination) => (
	<a {...props} className={classes("baui-skip-link", className)}>
		{children}
	</a>
);

export default SkipLink;
