import { example, translated } from "@stories/example";
import { home, trail } from "@stories/navigation";

import Breadcrumb from "@/components/navigation/Breadcrumb";

import BreadcrumbItem from "./BreadcrumbItem";

export default { title: "Navigation/BreadcrumbItem", component: BreadcrumbItem };

export const Playground = example("BreadcrumbItem", { children: "Orders", active: true }, (props) => (
	<Breadcrumb {...trail}>
		{home(props.lang)}
		<BreadcrumbItem {...props} />
	</Breadcrumb>
));

export const Translated = translated(Playground, { children: "الطلبات قيد المراجعة" });
