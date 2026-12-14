import { classes } from "@/shared/classes";
import type { Navigation } from "@/types/navigation";

/** Label this landmark. Auto docks below 39rem. Reserve 5.25rem plus the bottom safe gap in page and scroll padding. */
const Navbar = ({
	className,
	position = "auto",
	...props
}: Navigation & { position?: "auto" | "top" | "sticky" | "bottom" | "sidebar" }) => (
	<nav {...props} className={classes("baui-navbar", className)} data-position={position} />
);

export default Navbar;
