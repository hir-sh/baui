import type { ComponentProps, ComponentPropsWithRef, ReactNode } from "react";

import Link from "@/components/actions/Link";
import { classes } from "@/shared/classes";

type SplitLayoutProps = ComponentPropsWithRef<"div"> & {
	/** The list, such as a Stack with a heading and a List of links. It stands on the page without a box and marks the open item as selected. */
	list: ReactNode;
	/** The way back to the list, as the props of a Link. It shows above the open item where the list makes room for it. */
	back?: ComponentProps<typeof Link>;
	/** Set it while the address names an item. A phone or a tablet then shows the item in place of the list. */
	open?: boolean;
};

/**
 * A list beside the item that is open, such as orders or customers. Pass the item as children. The list stays in
 * view and scrolls on its own. Phones and tablets show one of the two at a time. Next to a Sidebar, collapse the
 * sidebar to its icons, so the page keeps its room.
 *
 * @use A list beside the item that is open, such as orders, customers or files.
 * @instead InboxLayout for conversations.
 * @instead DataGrid when people compare the records first.
 * @instead Drawer for a quick look at one record.
 * @tip Give the item its own address, open the first one on wide screens, and collapse the Sidebar to its icons.
 * @avoid Nothing open on a wide screen. Half of the page is empty then.
 */
const SplitLayout = ({ back, children, className, list, open = false, ...props }: SplitLayoutProps) => (
	<div {...props} className={classes("baui-split", className)} data-open={open || undefined}>
		<div className="baui-split-parts">
			<div className="baui-split-list">{list}</div>
			<div className="baui-split-item">
				{back && (
					<Link variant="quiet" {...back} className={classes("baui-split-back", back.className)}>
						<span aria-hidden="true" className="baui-chevron" data-toward="start" />
						{back.children}
					</Link>
				)}
				{children}
			</div>
		</div>
	</div>
);

export default SplitLayout;
