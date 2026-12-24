import { example, translated } from "@stories/example";
import { first, last, pages } from "@stories/navigation";

import Pagination from "@/components/navigation/Pagination";

import PaginationLink from "./PaginationLink";

export default { title: "Navigation/PaginationLink", component: PaginationLink };

export const Playground = example("PaginationLink", { children: "2", active: true, href: "#page-2" }, (props) => (
	<Pagination {...pages}>
		{first(props.lang)}
		<PaginationLink {...props} />
		{last(props.lang)}
	</Pagination>
));

export const Translated = translated(Playground, { children: "٢", "aria-label": "الصفحة الثانية من الطلبات" });
