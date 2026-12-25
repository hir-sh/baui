import type { PageLink } from "@/types/navigation";

/**
 * Use a page URL. Set active on the current page and rel on the previous and next links.
 *
 * @use One page in a Pagination you build yourself.
 */
const PaginationLink = ({ active = false, children, ...props }: PageLink) => (
	<a aria-current={active ? "page" : undefined} {...props}>
		{children}
	</a>
);

export default PaginationLink;
