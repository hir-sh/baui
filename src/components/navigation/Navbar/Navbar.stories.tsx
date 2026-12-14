import { example } from "@stories/example";
import { account, orders, store } from "@stories/navigation";

import NavbarLink from "@/components/navigation/NavbarLink";

import Navbar from "./Navbar";

export default { title: "Navigation/Navbar", component: Navbar };

export const Playground = example("Navbar", { ...store, position: "auto" }, (props) => (
	<Navbar {...props}>
		<NavbarLink href="#overview">Overview</NavbarLink>
		<NavbarLink {...orders} />
		{account}
	</Navbar>
));
