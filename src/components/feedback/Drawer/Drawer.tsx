import { type ComponentProps, type ReactNode, useId } from "react";

import IconButton from "@/components/actions/IconButton";
import Dialog from "@/components/feedback/Dialog";
import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

type DrawerProps = ComponentProps<typeof Dialog> & {
	/** The inline edges follow the writing direction. Bottom opens a sheet. */
	edge?: "start" | "end" | "bottom";
	/** Title in a header that stays in view while the body scrolls. It also names the drawer. */
	heading?: ReactNode;
	/** Controls between the heading and the close button, such as "Mark all read". */
	actions?: ReactNode;
	/** Accessible name of a close button at the end of the header. Omit it or leave it empty to add your own. */
	closeLabel?: string | undefined;
	/** Content pinned under the scrolling body, one full-width row per child, such as a sheet's two actions. */
	footer?: ReactNode;
};

type HeaderProps = Pick<DrawerProps, "actions" | "closeLabel" | "heading"> & { headingId: string; target: string };

// The header keeps the title, actions and close button together above the scrolling body.
// Divs, because a header or footer inside a dialog would count as the page's banner or contentinfo.
const header = ({ actions, closeLabel, heading, headingId, target }: HeaderProps) => (
	<div className="baui-drawer-header">
		{filled(heading) && <Heading id={headingId}>{heading}</Heading>}
		{filled(actions) && <div className="baui-drawer-actions">{actions}</div>}
		{filled(closeLabel) && (
			<IconButton aria-label={closeLabel} command="close" commandfor={target} variant="quiet">
				<Icon>
					<path d="m6 6 12 12M18 6 6 18" />
				</Icon>
			</IconButton>
		)}
	</div>
);

/**
 * Side panel or bottom sheet with the Dialog state API. Give it a heading and closeLabel for a header that stays
 * in view while the body scrolls, or name it with aria-labelledby and include your own close action.
 */
const Drawer = ({
	actions,
	children,
	className,
	closeLabel,
	edge = "end",
	footer,
	heading,
	id,
	...props
}: DrawerProps) => {
	const generatedId = useId();
	const target = id ?? generatedId;
	const headingId = `${target}-heading`;
	const titled = [heading, actions, closeLabel].some(filled);
	const framed = titled || filled(footer);
	const drawer = { ...props, className: classes("baui-drawer", className), "data-edge": edge };
	if (!framed) {
		return (
			<Dialog {...drawer} id={id}>
				{children}
			</Dialog>
		);
	}
	return (
		<Dialog aria-labelledby={filled(heading) ? headingId : undefined} {...drawer} data-framed="" id={target}>
			{titled && header({ actions, closeLabel, heading, headingId, target })}
			<div className="baui-drawer-body">{children}</div>
			{filled(footer) && <div className="baui-drawer-footer">{footer}</div>}
		</Dialog>
	);
};

export default Drawer;
