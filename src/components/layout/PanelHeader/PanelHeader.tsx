import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import Link from "@/components/actions/Link";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import type { Destination } from "@/types/navigation";

type PanelHeaderProps = ComponentPropsWithRef<"header"> & {
	/** Trailing link with an arrow, such as { href: "/posts", children: "All posts" }. */
	link?: Destination & { children: ReactNode };
	/** Short context after the children, such as a period or a count. It stays beside the title, and controls among the children still end the row. */
	subtitle?: ReactNode;
};

/**
 * Place a Heading first, then any actions. The subtitle and the link follow the children.
 *
 * @use The title of a Panel, with a link or a small control at its end.
 * @instead ChatHeader in a Chat.
 * @tip Put the Segmented or Select that changes the panel in here, after the Heading.
 * @avoid Several buttons beside the title. One quiet link or control is enough.
 */
const PanelHeader = ({ children, className, link, subtitle, ...props }: PanelHeaderProps): ReactElement => (
	<header {...props} className={classes("baui-panel-header", className)}>
		{children}
		{filled(subtitle) && <p className="baui-panel-subtitle">{subtitle}</p>}
		{link !== undefined && (
			<Link {...link} variant="quiet">
				{link.children}
				<Icon className="baui-link-arrow">
					<path d="M5 12h14m-6-6 6 6-6 6" />
				</Icon>
			</Link>
		)}
	</header>
);

export default PanelHeader;
