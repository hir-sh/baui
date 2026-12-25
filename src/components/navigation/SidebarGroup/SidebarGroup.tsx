import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { classes } from "@/shared/classes";

type SidebarGroupProps = ComponentPropsWithRef<"details"> & {
	/** Names the section in the row that opens and closes it. */
	label: ReactNode;
	/** Decorative icon. Top-level groups need one for the icon rail, where the label shows as a tooltip. */
	icon?: ReactElement | null;
};

/**
 * A section of a Sidebar with SidebarLink children or further groups. Set open on the group that holds the current
 * page. Opening and closing work without scripts. In the icon rail a press shows the labels and opens the group.
 *
 * @use Pages that belong to one topic, in an app with more than about eight places.
 */
const SidebarGroup = ({ children, className, icon, label, ...props }: SidebarGroupProps) => (
	<li>
		<details {...props} className={classes("baui-sidebar-group", className)}>
			<summary className="baui-sidebar-summary">
				{icon && <span aria-hidden="true">{icon}</span>}
				<span className="baui-sidebar-label">{label}</span>
				<span aria-hidden="true" className="baui-chevron baui-sidebar-chevron" />
			</summary>
			<ul className="baui-sidebar-list">{children}</ul>
		</details>
	</li>
);

export default SidebarGroup;
