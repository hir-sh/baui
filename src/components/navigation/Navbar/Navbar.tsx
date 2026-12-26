import type { ReactNode } from "react";

import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import type { Navigation } from "@/types/navigation";

type NavbarProps = Navigation & {
	/** Logo first, then the product name in its own element. The icon-only sidebar keeps the logo. Hidden in the phone dock. */
	brand?: ReactNode;
	/** Status card at the foot of a wide sidebar, such as background job health. Hidden in other positions. */
	footer?: ReactNode;
	/** Ends the links with a button that opens a popover by its id. Beside a Sidebar with the id "pages" use { label: "More", target: "pages-panel" }: it opens the drawer, and the Sidebar goes without its own menu button on phones. */
	more?: { label: string; target: string } | undefined;
	/** auto docks below 39rem and becomes a top bar. auto-sidebar docks below 39rem and becomes a sidebar. */
	position?: "auto" | "auto-sidebar" | "top" | "sticky" | "bottom" | "sidebar";
	/** For the sidebar from 39rem: docked, the default, stands on the page at the start edge of the window, from top to bottom. floating is a rounded panel beside the page. */
	variant?: "docked" | "floating";
};

/**
 * Label this landmark. Docked positions need 5.25rem plus the bottom safe gap in page and scroll padding.
 *
 * @use The navigation of a website, a landing page or an app with up to five places.
 * @instead Sidebar for an app with more places or for work all day.
 * @instead Tabs for parts of one record.
 * @tip Beside a Sidebar it is the bar of phones. Give it the four places of every day and `more` for the others.
 * @tip On a landing page, center three to five links and end with one action. On phones it becomes a bar at the bottom.
 * @avoid More than five places in view. A phone has no room for them.
 */
const Navbar = ({ brand, children, className, footer, more, position = "auto", variant, ...props }: NavbarProps) => (
	<nav {...props} className={classes("baui-navbar", className)} data-position={position} data-variant={variant}>
		{filled(brand) && <div className="baui-navbar-brand">{brand}</div>}
		<div className="baui-navbar-links baui-scroll-fade">
			{children}
			{more && (
				<span className="baui-navbar-more">
					<button className="baui-navbar-link" popoverTarget={more.target} type="button">
						<span aria-hidden="true">
							<Icon>
								<path d="M5 12h.01m7 0h.01m7 0h.01" />
							</Icon>
						</span>
						<span>{more.label}</span>
					</button>
				</span>
			)}
		</div>
		{filled(footer) && <div className="baui-navbar-footer">{footer}</div>}
	</nav>
);

export default Navbar;
