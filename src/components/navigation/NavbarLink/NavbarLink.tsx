import type { ReactElement } from "react";

import LinkCount from "@/components/navigation/LinkCount";
import { classes } from "@/shared/classes";
import type { Counted, PageLink } from "@/types/navigation";

type NavbarLinkProps = PageLink &
	Counted & {
		/** Decorative icon. Needed for the dock and the icon-only sidebar. */
		icon?: ReactElement | null;
	};

/**
 * Supply a short label as children and an optional decorative icon. Mark one destination active.
 *
 * @use One place in a Navbar.
 * @tip Use one word for it, and add an `icon` for the bar on phones.
 */
const NavbarLink = ({ active = false, children, className, count, countLabel, icon, ...props }: NavbarLinkProps) => (
	<a aria-current={active ? "page" : undefined} {...props} className={classes("baui-navbar-link", className)}>
		{icon && <span aria-hidden="true">{icon}</span>}
		<span>{children}</span>
		<LinkCount count={count} countLabel={countLabel} />
	</a>
);

export default NavbarLink;
