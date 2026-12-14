import type { ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { PageLink } from "@/types/navigation";

/** Supply a short label as children and an optional decorative icon. Mark one destination active. */
const NavbarLink = ({
	active = false,
	children,
	className,
	icon,
	...props
}: PageLink & { icon?: ReactElement | null }) => (
	<a aria-current={active ? "page" : undefined} {...props} className={classes("baui-navbar-link", className)}>
		{icon && <span aria-hidden="true">{icon}</span>}
		<span>{children}</span>
	</a>
);

export default NavbarLink;
