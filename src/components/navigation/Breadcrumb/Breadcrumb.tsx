import { classes } from "@/shared/classes";
import type { Navigation } from "@/types/navigation";

/** Give the trail a name and place BreadcrumbItem children in root-to-page order. */
const Breadcrumb = ({ children, className, ...props }: Navigation) => (
	<nav {...props} className={classes("baui-breadcrumb", className)}>
		<ol>{children}</ol>
	</nav>
);

export default Breadcrumb;
