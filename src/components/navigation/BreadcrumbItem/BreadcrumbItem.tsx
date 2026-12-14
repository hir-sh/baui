import type { Item } from "@/types/navigation";

/** Use a link for ancestors and plain text with active for the current page. */
const BreadcrumbItem = ({ active = false, ...props }: Item) => (
	<li aria-current={active ? "page" : undefined} {...props} />
);

export default BreadcrumbItem;
