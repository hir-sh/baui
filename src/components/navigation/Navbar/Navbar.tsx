import type { ReactNode } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import type { Navigation } from "@/types/navigation";

type NavbarProps = Navigation & {
	/** Logo first, then the product name in its own element. The icon-only sidebar keeps the logo. Hidden in the phone dock. */
	brand?: ReactNode;
	/** Status card at the foot of a wide sidebar, such as background job health. Hidden in other positions. */
	footer?: ReactNode;
	/** auto docks below 39rem and becomes a top bar. auto-sidebar docks below 39rem and becomes a sidebar. */
	position?: "auto" | "auto-sidebar" | "top" | "sticky" | "bottom" | "sidebar";
	/** For the sidebar from 39rem: docked fills the start edge of the window from top to bottom, floating is a rounded panel beside the page. Defaults to docked right inside a Shell, else to floating. */
	variant?: "docked" | "floating";
};

/** Label this landmark. Docked positions need 5.25rem plus the bottom safe gap in page and scroll padding. */
const Navbar = ({ brand, children, className, footer, position = "auto", variant, ...props }: NavbarProps) => (
	<nav {...props} className={classes("baui-navbar", className)} data-position={position} data-variant={variant}>
		{filled(brand) && <div className="baui-navbar-brand">{brand}</div>}
		<div className="baui-navbar-links baui-scroll-fade">{children}</div>
		{filled(footer) && <div className="baui-navbar-footer">{footer}</div>}
	</nav>
);

export default Navbar;
