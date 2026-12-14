import { classes } from "@/shared/classes";
import type { Navigation } from "@/types/navigation";

/** Name the result set and add PaginationLink children, including previous and next links where available. */
const Pagination = ({ className, ...props }: Navigation) => (
	<nav {...props} className={classes("baui-pagination", className)} />
);

export default Pagination;
