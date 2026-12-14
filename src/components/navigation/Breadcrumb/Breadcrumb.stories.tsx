import { example, translated } from "@stories/example";
import { home, trail } from "@stories/navigation";

import BreadcrumbItem from "@/components/navigation/BreadcrumbItem";

import Breadcrumb from "./Breadcrumb";

export default { title: "Navigation/Breadcrumb", component: Breadcrumb };

export const Playground = example("Breadcrumb", trail, (props) => (
	<Breadcrumb {...props}>
		{home(props.lang)}
		<BreadcrumbItem active>{props.lang === "ar" ? "الطلبات المستلمة مؤخرًا" : "Orders"}</BreadcrumbItem>
	</Breadcrumb>
));

export const Translated = translated(Playground, { "aria-label": "مسار التنقل في المتجر" });
