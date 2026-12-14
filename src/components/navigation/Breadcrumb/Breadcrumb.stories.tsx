import { example } from "@stories/example";
import { home, trail } from "@stories/navigation";

import BreadcrumbItem from "@/components/navigation/BreadcrumbItem";

import Breadcrumb from "./Breadcrumb";

export default { title: "Navigation/Breadcrumb", component: Breadcrumb };

export const Playground = example("Breadcrumb", trail, (props) => (
	<Breadcrumb {...props}>
		{home}
		<BreadcrumbItem active>Orders</BreadcrumbItem>
	</Breadcrumb>
));
