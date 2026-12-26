import { classes } from "@/shared/classes";
import type { Navigation } from "@/types/navigation";

/**
 * Give the trail a name and place BreadcrumbItem children in root-to-page order.
 *
 * @use The way back up from a page three or more levels deep, such as Products, Lamps, Halm floor lamp.
 * @instead SplitLayout with `back` for one level, such as a list and its item.
 * @instead Stepper for the steps of a form.
 * @avoid Using it one level below the start. A link back is enough there.
 */
const Breadcrumb = ({ children, className, ...props }: Navigation) => (
	<nav {...props} className={classes("baui-breadcrumb", className)}>
		<ol>{children}</ol>
	</nav>
);

export default Breadcrumb;
