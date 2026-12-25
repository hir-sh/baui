import type { ReactElement } from "react";

import LinkCount from "@/components/navigation/LinkCount";
import { classes } from "@/shared/classes";
import type { Counted, PageLink } from "@/types/navigation";

type SidebarLinkProps = PageLink &
	Counted & {
		/** Decorative icon. Top-level links need one for the icon rail, where the label shows as a tooltip. */
		icon?: ReactElement | null;
	};

/**
 * One destination in a Sidebar or SidebarGroup. Supply a short label as children and mark the current page active.
 *
 * @use One place in a Sidebar.
 * @tip Use one or two words, with an `icon`.
 */
const SidebarLink = ({ active = false, children, className, count, countLabel, icon, ...props }: SidebarLinkProps) => (
	<li>
		<a aria-current={active ? "page" : undefined} {...props} className={classes("baui-sidebar-link", className)}>
			{icon && <span aria-hidden="true">{icon}</span>}
			<span className="baui-sidebar-label">{children}</span>
			<LinkCount count={count} countLabel={countLabel} />
		</a>
	</li>
);

export default SidebarLink;
