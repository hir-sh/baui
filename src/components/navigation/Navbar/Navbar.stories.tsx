import { example, translated } from "@stories/example";
import { account, orders, store } from "@stories/navigation";

import NavbarLink from "@/components/navigation/NavbarLink";

import Navbar from "./Navbar";

export default { title: "Navigation/Navbar", component: Navbar };

export const Playground = example("Navbar", { ...store, position: "auto" }, (props) => (
	<Navbar {...props}>
		<NavbarLink href="#overview">{props.lang === "ar" ? "نظرة عامة" : "Overview"}</NavbarLink>
		<NavbarLink {...orders}>{props.lang === "ar" ? "الطلبات" : orders.children}</NavbarLink>
		{account(props.lang)}
	</Navbar>
));

export const Translated = translated(Playground, { "aria-label": "التنقل في لوحة المتجر" });
