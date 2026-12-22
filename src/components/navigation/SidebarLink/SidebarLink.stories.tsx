import { example, translated } from "@stories/example";
import { names } from "@stories/sidebar";

import Icon from "@/components/foundations/Icon";
import Sidebar from "@/components/navigation/Sidebar";

import SidebarLink from "./SidebarLink";

export default { title: "Navigation/SidebarLink", component: SidebarLink };

const inbox = (
	<Icon>
		<path d="M4 13h4l1 3h6l1-3h4M6 5h12l2 8v6H4v-6Z" />
	</Icon>
);

export const Playground = example(
	"SidebarLink",
	{ href: "#inbox", children: "Inbox", active: true, icon: inbox },
	(props) => (
		<Sidebar {...names(props.lang)} dir={props.dir} lang={props.lang}>
			<SidebarLink {...props} />
		</Sidebar>
	),
	{ icon: { control: "select", options: ["None", "Inbox"], mapping: { None: undefined, Inbox: inbox } } },
);

export const Translated = translated(Playground, { children: "البريد الوارد ورسائل العملاء المعلقة" });
