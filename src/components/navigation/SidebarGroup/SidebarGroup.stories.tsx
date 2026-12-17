import { example, translated } from "@stories/example";
import { names } from "@stories/sidebar";

import Icon from "@/components/foundations/Icon";
import Sidebar from "@/components/navigation/Sidebar";
import SidebarLink from "@/components/navigation/SidebarLink";

import SidebarGroup from "./SidebarGroup";

export default { title: "Navigation/SidebarGroup", component: SidebarGroup };

const box = (
	<Icon>
		<path d="M12 3 4 7.5v9L12 21l8-4.5v-9ZM4 7.5 12 12l8-4.5M12 12v9" />
	</Icon>
);

export const Playground = example(
	"SidebarGroup",
	{ label: "Products", icon: box, open: true },
	(props) => (
		<Sidebar {...names(props.lang)} dir={props.dir} lang={props.lang}>
			<SidebarGroup {...props}>
				<SidebarLink href="#catalog">{props.lang === "ar" ? "الكتالوج" : "Catalog"}</SidebarLink>
				<SidebarLink href="#inventory" active>
					{props.lang === "ar" ? "المخزون" : "Inventory"}
				</SidebarLink>
				<SidebarGroup label={props.lang === "ar" ? "المجموعات" : "Collections"} open>
					<SidebarLink href="#summer">{props.lang === "ar" ? "الصيف" : "Summer"}</SidebarLink>
				</SidebarGroup>
			</SidebarGroup>
		</Sidebar>
	),
	{ icon: { control: "select", options: ["None", "Box"], mapping: { None: undefined, Box: box } } },
);

export const Translated = translated(Playground, { label: "المنتجات والمخزون في كل المستودعات" });
