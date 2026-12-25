// The frame around every page of an app: a sidebar with all pages and, on phones, a dock with the ones of every day.
import { Avatar, Icon, Navbar, NavbarLink, Shell, Sidebar, SidebarLink, SkipLink } from "baui";
import {
	CalendarDays,
	ChartLine,
	House,
	Inbox,
	type LucideIcon,
	Package,
	ShoppingBag,
	Sprout,
	Users,
} from "lucide-react";
import type { ReactNode } from "react";

/** Take every icon from one set. Drawing your own looks broken next to the rest. */
export const icon = (Drawing: LucideIcon) => (
	<Icon>
		<Drawing />
	</Icon>
);

// Take the counts from your data, so they fall when something is done.
const pages = [
	{ id: "home", label: "Home", drawing: House },
	{ id: "orders", label: "Orders", drawing: ShoppingBag, count: 3, countLabel: "3 to pack" },
	{ id: "inbox", label: "Inbox", drawing: Inbox, count: 2, countLabel: "2 unread" },
	{ id: "visits", label: "Visits", drawing: CalendarDays },
	{ id: "products", label: "Products", drawing: Package },
	{ id: "customers", label: "Customers", drawing: Users },
	{ id: "reports", label: "Reports", drawing: ChartLine },
];

interface FrameProps {
	children: ReactNode;
	/** The open page, marked in the sidebar and the dock. */
	page: string;
	/** Set it on a page that brings a list of its own. The sidebar then shrinks to its icons. */
	narrow?: boolean;
}

export const Frame = ({ children, narrow = false, page }: FrameProps) => (
	<Shell>
		{/* These recipes keep the open item in the hash, so the link moves the focus and leaves the address alone. */}
		<SkipLink
			href="#main"
			onClick={(event) => {
				event.preventDefault();
				document.querySelector<HTMLElement>("#main")?.focus();
			}}
		>
			Skip to the page
		</SkipLink>
		<Sidebar
			aria-label="Fernway"
			brand={
				<>
					{icon(Sprout)}
					<strong>Fernway</strong>
				</>
			}
			closeLabel="Close menu"
			collapsed={narrow || "auto"}
			id="pages"
			menuLabel="Menu"
			pinned={
				<SidebarLink
					active={page === "settings"}
					href="#settings"
					icon={<Avatar alt="" name="Maya Lindt" tone="peach" />}
				>
					Maya
				</SidebarLink>
			}
		>
			{pages.map(({ drawing, id, label, ...counts }) => (
				<SidebarLink key={id} active={id === page} href={`#${id}`} icon={icon(drawing)} {...counts}>
					{label}
				</SidebarLink>
			))}
		</Sidebar>
		<main id="main" tabIndex={-1}>
			{children}
		</main>
		{/* Keep "More" even if every page fits. Without it a lone menu button takes the first row of phones. */}
		<Navbar aria-label="Every day" more={{ label: "More", target: "pages-panel" }}>
			{pages.slice(0, 4).map(({ drawing, id, label, ...counts }) => (
				<NavbarLink key={id} active={id === page} href={`#${id}`} icon={icon(drawing)} {...counts}>
					{label}
				</NavbarLink>
			))}
		</Navbar>
	</Shell>
);
