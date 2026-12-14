import { example, translated } from "@stories/example";
import { first, last, pages } from "@stories/navigation";

import PaginationLink from "@/components/navigation/PaginationLink";

import Pagination from "./Pagination";

export default { title: "Navigation/Pagination", component: Pagination };

export const Playground = example("Pagination", pages, (props) => (
	<Pagination {...props}>
		{first}
		<PaginationLink href="#page-2" active>
			2
		</PaginationLink>
		{last}
	</Pagination>
));

export const Translated = translated(Playground, { "aria-label": "صفحات طلبات المتجر" });
