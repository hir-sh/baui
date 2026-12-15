import { example, translated } from "@stories/example";

import Button from "@/components/actions/Button";
import Menu from "@/components/actions/Menu";

import MenuItem from "./MenuItem";

export default { title: "Actions/MenuItem", component: MenuItem };

export const Playground = example(
	"MenuItem",
	{ children: "Show archived orders", checked: true, disabled: false },
	(props) => (
		<div dir={props.dir} lang={props.lang}>
			<Button aria-haspopup="menu" popoverTarget="view-options" variant="secondary">
				{props.lang === "ar" ? "خيارات العرض" : "View options"}
			</Button>
			<Menu aria-label={props.lang === "ar" ? "خيارات العرض" : "View options"} id="view-options">
				<MenuItem {...props} />
				<MenuItem>{props.lang === "ar" ? "تصدير الطلبات" : "Export orders"}</MenuItem>
			</Menu>
		</div>
	),
);

export const Translated = translated(Playground, { children: "إظهار الطلبات المؤرشفة" });
