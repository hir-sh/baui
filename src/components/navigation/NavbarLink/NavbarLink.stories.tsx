import { example, translated } from "@stories/example";
import { account, orders, store } from "@stories/navigation";

import Icon from "@/components/foundations/Icon";
import Navbar from "@/components/navigation/Navbar";

import NavbarLink from "./NavbarLink";

export default { title: "Navigation/NavbarLink", component: NavbarLink };

export const Playground = example(
	"NavbarLink",
	orders,
	(props) => (
		<Navbar {...store}>
			<NavbarLink {...props} />
			{account(props.lang)}
		</Navbar>
	),
	{
		icon: {
			control: "select",
			options: ["None", "Bag"],
			mapping: {
				None: null,
				Bag: (
					<Icon>
						<path d="M5 7h14l2 14H3ZM9 8V5a3 3 0 0 1 6 0v3" />
					</Icon>
				),
			},
		},
	},
);

export const Translated = translated(Playground, { children: "طلباتي الحالية" });
