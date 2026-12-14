import { example } from "@stories/example";
import { home, trail } from "@stories/navigation";

import Breadcrumb from "@/components/navigation/Breadcrumb";

import BreadcrumbItem from "./BreadcrumbItem";

export default { title: "Navigation/BreadcrumbItem", component: BreadcrumbItem };

export const Playground = example("BreadcrumbItem", { children: "Orders", active: true }, (props) => (
	<Breadcrumb {...trail}>
		{home}
		<BreadcrumbItem {...props} />
	</Breadcrumb>
));
