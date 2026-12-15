import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import Link from "@/components/actions/Link";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import type { Destination } from "@/types/navigation";

type PanelHeaderProps = ComponentPropsWithRef<"header"> & {
	/** Trailing link with a chevron, such as { href: "/posts", children: "All posts" }. */
	link?: Destination & { children: ReactNode };
	/** Short context after the children, such as a period or a count. Pass only the Heading as children with it. */
	subtitle?: ReactNode;
};

/** Place a Heading first, then any actions. The subtitle and the link follow the children. */
const PanelHeader = ({ children, className, link, subtitle, ...props }: PanelHeaderProps): ReactElement => (
	<header {...props} className={classes("baui-panel-header", className)}>
		{children}
		{filled(subtitle) && <p className="baui-panel-subtitle">{subtitle}</p>}
		{link !== undefined && (
			<Link {...link} variant="quiet">
				{link.children}
				<svg
					aria-hidden="true"
					className="baui-panel-chevron"
					fill="none"
					stroke="currentColor"
					strokeLinecap="round"
					strokeLinejoin="round"
					strokeWidth="2"
					viewBox="0 0 24 24"
				>
					<path d="m9 6 6 6-6 6" />
				</svg>
			</Link>
		)}
	</header>
);

export default PanelHeader;
