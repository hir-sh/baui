import { example, translated } from "@stories/example";
import { account, orders, store } from "@stories/navigation";

import Badge from "@/components/data/Badge";
import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import Shell from "@/components/layout/Shell";
import Avatar from "@/components/media/Avatar";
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

const glyph = (d: string) => (
	<Icon>
		<path d={d} />
	</Icon>
);

/** Docks on phones, keeps icons on tablets and shows labels, brand and a status card on desktops. */
export const AutoSidebar = {
	render: () => (
		<Shell>
			<Navbar
				aria-label="Studio"
				brand={
					<>
						<Avatar alt="" name="Studio" tone="lavender" />
						<span>Studio</span>
					</>
				}
				footer={<Badge tone="success">All agents running</Badge>}
				position="auto-sidebar"
			>
				<NavbarLink href="#home" icon={glyph("M4 11 12 4l8 7v9h-5v-6H9v6H4Z")} active>
					Home
				</NavbarLink>
				<NavbarLink count={2} countLabel="2 unread" href="#inbox" icon={glyph("M4 6h16v12H4ZM4 7l8 6 8-6")}>
					Inbox
				</NavbarLink>
				<NavbarLink href="#calendar" icon={glyph("M5 6h14v14H5ZM5 10h14M9 4v4M15 4v4")}>
					Calendar
				</NavbarLink>
				<NavbarLink href="#agents" icon={glyph("M8 8h8v8H8ZM12 4v4M12 16v4M4 12h4M16 12h4")}>
					Agents
				</NavbarLink>
			</Navbar>
			<main>
				<Heading level={1}>Today</Heading>
			</main>
		</Shell>
	),
};
