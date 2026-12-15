import type { ReactElement, ReactNode } from "react";

import Badge from "@/components/data/Badge";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import type { PageLink } from "@/types/navigation";

type NavbarLinkProps = PageLink & {
	/** Short count after the label, such as 2 unread messages. Zero, false and empty render nothing. Sits on the icon in a dock or an icon-only sidebar. */
	count?: ReactNode;
	/** Replaces the spoken number when it alone is unclear, so include the number: "2 unread". */
	countLabel?: string;
	/** Decorative icon. Needed for the dock and the icon-only sidebar. */
	icon?: ReactElement | null;
};

// The count pill after a space, or nothing for an absent, zero, false or empty count.
const countPill = (count: ReactNode, countLabel: string | undefined) =>
	filled(count) &&
	count !== 0 && (
		<>
			{" "}
			<Badge className="baui-navbar-count" variant="count">
				<span aria-hidden={countLabel === undefined ? undefined : true}>{count}</span>
				{countLabel !== undefined && <span className="baui-sr">{countLabel}</span>}
			</Badge>
		</>
	);

/** Supply a short label as children and an optional decorative icon. Mark one destination active. */
const NavbarLink = ({ active = false, children, className, count, countLabel, icon, ...props }: NavbarLinkProps) => (
	<a aria-current={active ? "page" : undefined} {...props} className={classes("baui-navbar-link", className)}>
		{icon && <span aria-hidden="true">{icon}</span>}
		<span>{children}</span>
		{countPill(count, countLabel)}
	</a>
);

export default NavbarLink;
