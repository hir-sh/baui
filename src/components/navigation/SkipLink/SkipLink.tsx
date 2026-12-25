import { classes } from "@/shared/classes";
import type { Destination } from "@/types/navigation";

/**
 * Place first in the tab order. Point href to the main content with tabIndex={-1}.
 *
 * @use The first thing on a page with a navigation, for people who use the keyboard.
 */
const SkipLink = ({ children, className, ...props }: Destination) => (
	<a {...props} className={classes("baui-skip-link", className)}>
		{children}
	</a>
);

export default SkipLink;
