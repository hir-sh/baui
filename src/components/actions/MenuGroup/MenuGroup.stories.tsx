import { choice, example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Button from "@/components/actions/Button";
import Menu from "@/components/actions/Menu";
import MenuItem from "@/components/actions/MenuItem";

import MenuGroup from "./MenuGroup";

export default { title: "Actions/MenuGroup", component: MenuGroup };

const options = [
	{ label: "Newest first", value: "new" },
	{ label: "Largest total", value: "total" },
	{ label: "Customer name", value: "name" },
];

export const Playground = example(
	"MenuGroup",
	{ defaultValue: "new", label: "Sort by", options },
	(props) => {
		const [view, show, archived, returns] =
			props.lang === "ar"
				? ["عرض", "إظهار", "الطلبات المؤرشفة", "المرتجعات"]
				: ["View", "Show", "Archived orders", "Returns"];
		return (
			<div dir={props.dir} lang={props.lang}>
				<Button aria-haspopup="menu" popoverTarget="order-view" variant="secondary">
					{view}
				</Button>
				<Menu aria-label={view} id="order-view">
					<MenuGroup {...props} />
					<MenuGroup label={show}>
						<MenuItem checked={false}>{archived}</MenuItem>
						<MenuItem checked>{returns}</MenuItem>
					</MenuGroup>
				</Menu>
			</div>
		);
	},
	{ onValueChange: choice("Log", fn()) },
);

export const Translated = translated(Playground, {
	label: "ترتيب حسب",
	options: [
		{ label: "الأحدث أولًا", value: "new" },
		{ label: "الأعلى قيمة", value: "total" },
		{ label: "اسم العميل", value: "name" },
	],
});
